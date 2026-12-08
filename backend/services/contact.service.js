import mongoose from 'mongoose';
import { Company, Contact, Lead, User } from '../models/index.js';
import AppError from '../utils/AppError.js';
import {
  buildCompanyReadScope,
  getManagerTeamRepIds,
  isAdmin,
  isMarketingManager,
  isSalesManager,
  isSalesRep,
} from './scope.service.js';

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function sanitizeCompanySummary(company) {
  if (!company) return null;
  if (typeof company === 'object' && company._id) {
    return {
      id: company._id.toString(),
      name: company.name,
      industry: company.industry,
      status: company.status,
      isArchived: Boolean(company.isArchived),
      assignedTo: company.assignedTo ? company.assignedTo.toString() : null,
    };
  }
  return { id: company.toString() };
}

function sanitizeUserSummary(user) {
  if (!user) return null;
  if (typeof user === 'object' && user._id) {
    return {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
    };
  }
  return { id: user.toString() };
}

export function sanitizeContact(contact) {
  if (!contact) return null;
  const companyId =
    contact.companyId && typeof contact.companyId === 'object' && contact.companyId._id
      ? contact.companyId._id.toString()
      : contact.companyId?.toString() ?? null;

  return {
    id: contact._id.toString(),
    firstName: contact.firstName,
    lastName: contact.lastName,
    fullName: `${contact.firstName} ${contact.lastName}`.trim(),
    email: contact.email,
    phone: contact.phone,
    designation: contact.designation,
    companyId,
    company:
      contact.companyId && typeof contact.companyId === 'object' && contact.companyId._id
        ? sanitizeCompanySummary(contact.companyId)
        : null,
    createdBy: sanitizeUserSummary(contact.createdBy),
    createdAt: contact.createdAt,
    updatedAt: contact.updatedAt,
  };
}

async function resolveActorCompanyScope(actor) {
  if (isMarketingManager(actor)) {
    throw new AppError(
      'Marketing Managers do not have access to contact PII.',
      403,
      'FORBIDDEN_ROLE',
    );
  }
  const teamRepIds = isSalesManager(actor)
    ? await getManagerTeamRepIds(User, actor._id)
    : [];
  return {
    teamRepIds,
    companyScopeFilter: buildCompanyReadScope(actor, teamRepIds),
  };
}

function isCompanyInScope(actor, company, teamRepIds = []) {
  if (isAdmin(actor)) return true;
  const assigneeId = company.assignedTo ? company.assignedTo.toString() : null;
  if (isSalesManager(actor)) {
    if (!assigneeId) return true;
    return teamRepIds.some((id) => id.toString() === assigneeId);
  }
  if (isSalesRep(actor)) {
    return assigneeId === actor._id.toString();
  }
  return false;
}

async function assertAccessibleCompany(actor, companyId, { requireActive = true } = {}) {
  const { teamRepIds } = await resolveActorCompanyScope(actor);
  const company = await Company.findById(companyId)
    .select('_id name industry status isArchived assignedTo')
    .lean();

  if (!company) {
    throw new AppError('Company not found.', 404, 'COMPANY_NOT_FOUND');
  }
  if (company.isArchived && !isAdmin(actor)) {
    throw new AppError('Company not found.', 404, 'COMPANY_NOT_FOUND');
  }
  if (!isCompanyInScope(actor, company, teamRepIds)) {
    throw new AppError(
      'You do not have permission to access contacts for this company.',
      403,
      'FORBIDDEN_SCOPE',
    );
  }
  if (requireActive && company.isArchived) {
    throw new AppError(
      'Cannot create or modify contacts for an archived company.',
      409,
      'COMPANY_ARCHIVED',
    );
  }
  return { company, teamRepIds };
}

export async function listContacts({ actor, query }) {
  const { companyScopeFilter } = await resolveActorCompanyScope(actor);

  const page = query.page || 1;
  const limit = query.limit || 10;
  const skip = (page - 1) * limit;

  const filter = {};

  if (query.companyId) {
    await assertAccessibleCompany(actor, query.companyId, { requireActive: false });
    filter.companyId = query.companyId;
  } else {
    const companyFilter = { ...companyScopeFilter };
    if (!isAdmin(actor) || !query.includeArchived) {
      companyFilter.isArchived = false;
    }
    const accessibleCompanyIds = await Company.find(companyFilter).distinct('_id');
    filter.companyId = { $in: accessibleCompanyIds };
  }

  if (query.search) {
    const regex = new RegExp(escapeRegex(query.search), 'i');
    filter.$or = [
      { firstName: regex },
      { lastName: regex },
      { email: regex },
      { designation: regex },
    ];
  }

  const sortDirection = query.sortOrder === 'asc' ? 1 : -1;
  const sort =
    query.sortBy === 'firstName'
      ? { firstName: sortDirection, lastName: sortDirection, _id: 1 }
      : { [query.sortBy || 'createdAt']: sortDirection, _id: 1 };

  const [contacts, total] = await Promise.all([
    Contact.find(filter)
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .populate('companyId', 'name industry status isArchived assignedTo')
      .populate('createdBy', 'name email')
      .lean(),
    Contact.countDocuments(filter),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return {
    contacts: contacts.map(sanitizeContact),
    meta: {
      page,
      limit,
      total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    },
  };
}

export async function getContactById({ actor, contactId }) {
  const { teamRepIds } = await resolveActorCompanyScope(actor);

  const contact = await Contact.findById(contactId)
    .populate('companyId', 'name industry status isArchived assignedTo')
    .populate('createdBy', 'name email')
    .lean();

  if (!contact || !contact.companyId) {
    throw new AppError('Contact not found.', 404, 'CONTACT_NOT_FOUND');
  }
  if (contact.companyId.isArchived && !isAdmin(actor)) {
    throw new AppError('Contact not found.', 404, 'CONTACT_NOT_FOUND');
  }
  if (!isCompanyInScope(actor, contact.companyId, teamRepIds)) {
    throw new AppError(
      'You do not have permission to access this contact.',
      403,
      'FORBIDDEN_SCOPE',
    );
  }

  return {
    contact: sanitizeContact(contact),
  };
}

export async function createContact({ actor, payload }) {
  await assertAccessibleCompany(actor, payload.companyId, { requireActive: true });

  const normalizedEmail = payload.email.trim().toLowerCase();
  const duplicate = await Contact.exists({
    companyId: payload.companyId,
    email: normalizedEmail,
  });
  if (duplicate) {
    throw new AppError(
      'A contact with this email already exists for the selected company.',
      409,
      'DUPLICATE_CONTACT',
    );
  }

  let created;
  try {
    created = await Contact.create({
      firstName: payload.firstName,
      lastName: payload.lastName,
      email: normalizedEmail,
      phone: payload.phone,
      designation: payload.designation,
      companyId: payload.companyId,
      createdBy: actor._id,
    });
  } catch (err) {
    if (err?.code === 11000) {
      throw new AppError(
        'A contact with this email already exists for the selected company.',
        409,
        'DUPLICATE_CONTACT',
      );
    }
    throw err;
  }

  const populated = await Contact.findById(created._id)
    .populate('companyId', 'name industry status isArchived assignedTo')
    .populate('createdBy', 'name email')
    .lean();

  return {
    contact: sanitizeContact(populated),
  };
}

export async function updateContact({ actor, contactId, payload }) {
  const { teamRepIds } = await resolveActorCompanyScope(actor);

  const session = await mongoose.startSession();
  let updatedContactId = null;

  try {
    await session.withTransaction(async () => {
      const contact = await Contact.findById(contactId).session(session);
      if (!contact) {
        throw new AppError('Contact not found.', 404, 'CONTACT_NOT_FOUND');
      }

      const currentCompany = await Company.findById(contact.companyId)
        .select('_id isArchived assignedTo')
        .session(session)
        .lean();

      if (!currentCompany || (currentCompany.isArchived && !isAdmin(actor))) {
        throw new AppError('Contact not found.', 404, 'CONTACT_NOT_FOUND');
      }
      if (!isCompanyInScope(actor, currentCompany, teamRepIds)) {
        throw new AppError(
          'You do not have permission to update this contact.',
          403,
          'FORBIDDEN_SCOPE',
        );
      }
      if (currentCompany.isArchived) {
        throw new AppError(
          'Contacts belonging to an archived company cannot be modified.',
          409,
          'COMPANY_ARCHIVED',
        );
      }

      let targetCompanyId = contact.companyId.toString();
      if (payload.companyId !== undefined && payload.companyId !== targetCompanyId) {
        if (isSalesRep(actor)) {
          throw new AppError(
            'Sales Representatives cannot reassign a contact to another company.',
            403,
            'FORBIDDEN_ROLE',
          );
        }

        const referencedByLead = await Lead.exists({ contactId: contact._id }).session(session);
        if (referencedByLead) {
          throw new AppError(
            'Cannot change company for a contact referenced by existing leads.',
            409,
            'RESOURCE_IN_USE',
          );
        }

        const nextCompany = await Company.findById(payload.companyId)
          .select('_id isArchived assignedTo')
          .session(session)
          .lean();
        if (!nextCompany || (nextCompany.isArchived && !isAdmin(actor))) {
          throw new AppError('Company not found.', 404, 'COMPANY_NOT_FOUND');
        }
        if (!isCompanyInScope(actor, nextCompany, teamRepIds)) {
          throw new AppError(
            'You do not have permission to access contacts for this company.',
            403,
            'FORBIDDEN_SCOPE',
          );
        }
        if (nextCompany.isArchived) {
          throw new AppError(
            'Cannot create or modify contacts for an archived company.',
            409,
            'COMPANY_ARCHIVED',
          );
        }

        targetCompanyId = payload.companyId;
        contact.companyId = payload.companyId;
      }

      const nextEmail =
        payload.email !== undefined ? payload.email.trim().toLowerCase() : contact.email;

      if (
        nextEmail !== contact.email ||
        targetCompanyId !== contact.companyId.toString() ||
        payload.companyId !== undefined
      ) {
        const duplicate = await Contact.exists({
          _id: { $ne: contact._id },
          companyId: targetCompanyId,
          email: nextEmail,
        }).session(session);
        if (duplicate) {
          throw new AppError(
            'A contact with this email already exists for the selected company.',
            409,
            'DUPLICATE_CONTACT',
          );
        }
      }

      if (payload.firstName !== undefined) contact.firstName = payload.firstName;
      if (payload.lastName !== undefined) contact.lastName = payload.lastName;
      if (payload.email !== undefined) contact.email = nextEmail;
      if (payload.phone !== undefined) contact.phone = payload.phone;
      if (payload.designation !== undefined) contact.designation = payload.designation;

      try {
        await contact.save({ session });
      } catch (err) {
        if (err?.code === 11000) {
          throw new AppError(
            'A contact with this email already exists for the selected company.',
            409,
            'DUPLICATE_CONTACT',
          );
        }
        throw err;
      }

      updatedContactId = contact._id;
    });
  } finally {
    await session.endSession();
  }

  const populated = await Contact.findById(updatedContactId)
    .populate('companyId', 'name industry status isArchived assignedTo')
    .populate('createdBy', 'name email')
    .lean();

  return {
    contact: sanitizeContact(populated),
  };
}

export async function deleteContact({ actor, contactId }) {
  if (isMarketingManager(actor) || isSalesRep(actor)) {
    throw new AppError(
      'You do not have permission to delete contacts.',
      403,
      'FORBIDDEN_ROLE',
    );
  }

  const { teamRepIds } = await resolveActorCompanyScope(actor);

  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      const contact = await Contact.findById(contactId).session(session).lean();
      if (!contact) {
        throw new AppError('Contact not found.', 404, 'CONTACT_NOT_FOUND');
      }

      const company = await Company.findById(contact.companyId)
        .select('_id isArchived assignedTo')
        .session(session)
        .lean();
      if (!company) {
        throw new AppError('Contact not found.', 404, 'CONTACT_NOT_FOUND');
      }
      if (!isCompanyInScope(actor, company, teamRepIds)) {
        throw new AppError(
          'You do not have permission to delete this contact.',
          403,
          'FORBIDDEN_SCOPE',
        );
      }

      const referencedByLead = await Lead.exists({ contactId: contact._id }).session(session);
      if (referencedByLead) {
        throw new AppError(
          'Contact is referenced by one or more leads and cannot be deleted.',
          409,
          'RESOURCE_IN_USE',
        );
      }

      const deleted = await Contact.deleteOne({ _id: contact._id }, { session });
      if (deleted.deletedCount === 0) {
        throw new AppError('Contact not found.', 404, 'CONTACT_NOT_FOUND');
      }
    });
  } finally {
    await session.endSession();
  }

  return { deleted: true };
}
