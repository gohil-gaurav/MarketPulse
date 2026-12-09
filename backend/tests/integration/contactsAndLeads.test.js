import crypto from 'node:crypto';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../../app.js';
import { syncAllModelIndexes } from '../../config/db.js';
import { getEnv } from '../../config/env.js';
import { Company, Contact, Lead, User } from '../../models/index.js';
import { hashPassword } from '../../utils/password.js';
import { connectTestDatabase, disconnectTestDatabase } from '../setup.js';

describe('MP-031 Contacts, Leads & Sales Workflow Integration Tests', () => {
  let app;
  let testEnv;
  const runPrefix = `mp031_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
  const ownedUserIds = new Set();
  const ownedCompanyIds = new Set();
  const ownedContactIds = new Set();
  const ownedLeadIds = new Set();

  const testEmail = (label) => `${runPrefix}_${label}@marketpulse.test`;

  async function createUserDirect({ label, role, isActive = true, managerId = null, password = 'Password123!' }) {
    const passwordHash = await hashPassword(password, 10);
    const doc = await User.create({
      recordType: 'user',
      name: `User ${label}`,
      email: testEmail(label),
      passwordHash,
      role,
      phone: '+91 98111 11111',
      managerId,
      isActive,
      sessions: [],
    });
    ownedUserIds.add(doc._id.toString());
    return doc;
  }

  async function loginAs(email, password = 'Password123!') {
    const res = await request(app).post('/api/auth/login').send({ email, password });
    expect(res.status).toBe(200);
    return res.body.data.token;
  }

  async function cleanupOwnedRecords() {
    if (ownedLeadIds.size > 0) {
      await Lead.deleteMany({ _id: { $in: Array.from(ownedLeadIds) } });
      ownedLeadIds.clear();
    }
    if (ownedContactIds.size > 0) {
      await Contact.deleteMany({ _id: { $in: Array.from(ownedContactIds) } });
      ownedContactIds.clear();
    }
    if (ownedCompanyIds.size > 0) {
      await Company.deleteMany({ _id: { $in: Array.from(ownedCompanyIds) } });
      ownedCompanyIds.clear();
    }
    if (ownedUserIds.size > 0) {
      await User.deleteMany({ _id: { $in: Array.from(ownedUserIds) } });
      ownedUserIds.clear();
    }
  }

  let adminUser;
  let managerA;
  let managerB;
  let repA1;
  let repA2;
  let repB1;
  let inactiveRepA;
  let marketingUser;
  let noteOnlyUser;

  let adminToken;
  let managerAToken;
  let managerBToken;
  let repA1Token;
  let repB1Token;
  let marketingToken;

  let companyA1;
  let companyB1;
  let archivedCompany;
  let contactA1;
  let contactB1;

  beforeAll(async () => {
    await connectTestDatabase();
    await syncAllModelIndexes();
    testEnv = getEnv();
    app = createApp({
      env: testEnv,
      apiLimiterOptions: { max: 1000 },
      authLimiterOptions: { max: 1000 },
    });

    adminUser = await createUserDirect({ label: 'admin', role: 'Admin' });
    managerA = await createUserDirect({ label: 'mgrA', role: 'Sales Manager' });
    managerB = await createUserDirect({ label: 'mgrB', role: 'Sales Manager' });
    repA1 = await createUserDirect({ label: 'repA1', role: 'Sales Representative', managerId: managerA._id });
    repA2 = await createUserDirect({ label: 'repA2', role: 'Sales Representative', managerId: managerA._id });
    repB1 = await createUserDirect({ label: 'repB1', role: 'Sales Representative', managerId: managerB._id });
    inactiveRepA = await createUserDirect({
      label: 'inactiveRepA',
      role: 'Sales Representative',
      managerId: managerA._id,
      isActive: false,
    });
    marketingUser = await createUserDirect({ label: 'mkt', role: 'Marketing Manager' });
    noteOnlyUser = await createUserDirect({ label: 'noteAuthor', role: 'Admin' });

    adminToken = await loginAs(adminUser.email);
    managerAToken = await loginAs(managerA.email);
    managerBToken = await loginAs(managerB.email);
    repA1Token = await loginAs(repA1.email);
    repB1Token = await loginAs(repB1.email);
    marketingToken = await loginAs(marketingUser.email);

    const compA1Res = await request(app)
      .post('/api/companies')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: `${runPrefix} Zaveri Jewellers`,
        industry: 'Jewellery Retail',
        location: 'Mumbai',
        employeeCount: 120,
        annualRevenue: '50000000.00',
        size: 'Medium',
        assignedTo: repA1._id.toString(),
      });
    expect(compA1Res.status).toBe(201);
    companyA1 = compA1Res.body.data.company;
    ownedCompanyIds.add(companyA1._id);

    const compB1Res = await request(app)
      .post('/api/companies')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: `${runPrefix} Surat Diamond Works`,
        industry: 'Diamond Manufacturing',
        location: 'Surat',
        employeeCount: 300,
        annualRevenue: '90000000.00',
        size: 'Large',
        assignedTo: repB1._id.toString(),
      });
    expect(compB1Res.status).toBe(201);
    companyB1 = compB1Res.body.data.company;
    ownedCompanyIds.add(companyB1._id);

    const archRes = await request(app)
      .post('/api/companies')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: `${runPrefix} Archived Gems`,
        industry: 'Wholesale',
        location: 'Jaipur',
        employeeCount: 30,
        annualRevenue: '1000000.00',
        size: 'Small',
        assignedTo: repA1._id.toString(),
      });
    expect(archRes.status).toBe(201);
    archivedCompany = archRes.body.data.company;
    ownedCompanyIds.add(archivedCompany._id);
    await request(app)
      .delete(`/api/companies/${archivedCompany._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
  }, 60000);

  afterAll(async () => {
    await cleanupOwnedRecords();
    await disconnectTestDatabase();
  });

  describe('Contacts CRUD, Validation, Scope & Deletion Guards', () => {
    it('creates contacts, enforces duplicate (companyId, email), archived company check, and Marketing PII denial', async () => {
      // Rep A1 creates contact for assigned companyA1
      const c1 = await request(app)
        .post('/api/contacts')
        .set('Authorization', `Bearer ${repA1Token}`)
        .send({
          firstName: 'Aarav',
          lastName: 'Mehta',
          email: `aarav.${runPrefix}@zaveri.in`,
          phone: '+91 98200 11111',
          designation: 'Head of IT',
          companyId: companyA1._id,
        });
      expect(c1.status).toBe(201);
      contactA1 = c1.body.data.contact;
      ownedContactIds.add(contactA1.id);

      // Duplicate (companyId, email) -> 409
      const dup = await request(app)
        .post('/api/contacts')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          firstName: 'Aarav2',
          lastName: 'Mehta2',
          email: `AARAV.${runPrefix}@zaveri.in`,
          phone: '+91 98200 11112',
          designation: 'CTO',
          companyId: companyA1._id,
        });
      expect(dup.status).toBe(409);
      expect(dup.body.error.code).toBe('DUPLICATE_CONTACT');

      // Archived company -> 409 for Admin, 404 for Rep
      const archAdmin = await request(app)
        .post('/api/contacts')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          firstName: 'Arch',
          lastName: 'User',
          email: `arch.${runPrefix}@gems.in`,
          phone: '+91 98200 22222',
          designation: 'Owner',
          companyId: archivedCompany._id,
        });
      expect(archAdmin.status).toBe(409);

      // Rep A1 cannot create contact for companyB1 (out of scope) -> 403
      const crossRep = await request(app)
        .post('/api/contacts')
        .set('Authorization', `Bearer ${repA1Token}`)
        .send({
          firstName: 'Cross',
          lastName: 'Rep',
          email: `cross.${runPrefix}@surat.in`,
          phone: '+91 98200 33333',
          designation: 'Director',
          companyId: companyB1._id,
        });
      expect(crossRep.status).toBe(403);

      // Admin creates contactB1 for companyB1
      const cB1 = await request(app)
        .post('/api/contacts')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          firstName: 'Bhavna',
          lastName: 'Shah',
          email: `bhavna.${runPrefix}@surat.in`,
          phone: '+91 98200 44444',
          designation: 'Procurement Lead',
          companyId: companyB1._id,
        });
      expect(cB1.status).toBe(201);
      contactB1 = cB1.body.data.contact;
      ownedContactIds.add(contactB1.id);

      // Marketing Manager denied all contact endpoints -> 403
      const mktList = await request(app)
        .get('/api/contacts')
        .set('Authorization', `Bearer ${marketingToken}`);
      expect(mktList.status).toBe(403);

      // Sales Rep A1 sees only companyA1 contacts; search & companyId filter work
      const repList = await request(app)
        .get('/api/contacts')
        .query({ search: 'Aarav', companyId: companyA1._id })
        .set('Authorization', `Bearer ${repA1Token}`);
      expect(repList.status).toBe(200);
      expect(repList.body.data.contacts.some((c) => c.id === contactA1.id)).toBe(true);
      expect(repList.body.data.contacts.some((c) => c.id === contactB1.id)).toBe(false);

      // Sales Rep cannot reassign contact companyId or delete contact -> 403
      const repReassign = await request(app)
        .put(`/api/contacts/${contactA1.id}`)
        .set('Authorization', `Bearer ${repA1Token}`)
        .send({ companyId: companyB1._id });
      expect(repReassign.status).toBe(403);

      const repDel = await request(app)
        .delete(`/api/contacts/${contactA1.id}`)
        .set('Authorization', `Bearer ${repA1Token}`);
      expect(repDel.status).toBe(403);
    });
  });

  describe('Leads CRUD, Transitions, Concurrency, Assignment, Notes & Integrity', () => {
    let leadA1;
    let leadLost;

    it('rejects cross-company contact mismatch, inactive rep, mass assignment, and creates valid lead with Decimal128 precision', async () => {
      // Mismatched contactB1 with companyA1 -> 400 CONTACT_COMPANY_MISMATCH
      const mismatch = await request(app)
        .post('/api/leads')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: `${runPrefix} Mismatch Lead`,
          companyId: companyA1._id,
          contactId: contactB1.id,
          assignedTo: repA1._id.toString(),
          estimatedValue: '250000.00',
        });
      expect(mismatch.status).toBe(400);
      expect(mismatch.body.error.code).toBe('CONTACT_COMPANY_MISMATCH');

      // Inactive rep -> 400 INVALID_ASSIGNEE
      const inactiveAssign = await request(app)
        .post('/api/leads')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: `${runPrefix} Inactive Rep Lead`,
          companyId: companyA1._id,
          contactId: contactA1.id,
          assignedTo: inactiveRepA._id.toString(),
          estimatedValue: '100000.00',
        });
      expect(inactiveAssign.status).toBe(400);

      // Rep A1 cannot assign lead to repA2 -> 403
      const repAssignOther = await request(app)
        .post('/api/leads')
        .set('Authorization', `Bearer ${repA1Token}`)
        .send({
          title: `${runPrefix} Rep Assign Other`,
          companyId: companyA1._id,
          contactId: contactA1.id,
          assignedTo: repA2._id.toString(),
          estimatedValue: '100000.00',
        });
      expect(repAssignOther.status).toBe(403);

      // Valid lead creation by Rep A1 with Decimal128 precision
      const created = await request(app)
        .post('/api/leads')
        .set('Authorization', `Bearer ${repA1Token}`)
        .send({
          title: `${runPrefix} JewelERP Enterprise`,
          companyId: companyA1._id,
          contactId: contactA1.id,
          estimatedValue: '1234567890.99',
          nextFollowUpAt: '2026-12-25',
          note: 'Initial discovery call scheduled.',
        });
      expect(created.status).toBe(201);
      leadA1 = created.body.data.lead;
      ownedLeadIds.add(leadA1.id);
      expect(leadA1.status).toBe('New');
      expect(leadA1.estimatedValue).toBe('1234567890.99');
      expect(leadA1.notes).toHaveLength(1);
      expect(leadA1.notes[0].createdBy.id).toBe(repA1._id.toString());

      // Protected contact deletion when referenced by lead -> 409 RESOURCE_IN_USE
      const delReferencedContact = await request(app)
        .delete(`/api/contacts/${contactA1.id}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(delReferencedContact.status).toBe(409);
      expect(delReferencedContact.body.error.code).toBe('RESOURCE_IN_USE');

      // Admin cannot move contactA1 to companyB1 while referenced by leadA1 -> 409
      const moveReferencedContact = await request(app)
        .put(`/api/contacts/${contactA1.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ companyId: companyB1._id });
      expect(moveReferencedContact.status).toBe(409);

      // Protected-field mass assignment rejected -> 400
      const massAssign = await request(app)
        .put(`/api/leads/${leadA1.id}`)
        .set('Authorization', `Bearer ${repA1Token}`)
        .send({ assignedTo: repA2._id.toString() });
      expect(massAssign.status).toBe(400);
    });

    it('enforces 7-stage transition graph, concurrent status updates, Lost reopening, and Converted terminal state', async () => {
      // Forbidden jump New -> Converted -> 400
      const badJump = await request(app)
        .put(`/api/leads/${leadA1.id}`)
        .set('Authorization', `Bearer ${repA1Token}`)
        .send({ status: 'Converted' });
      expect(badJump.status).toBe(400);

      // Valid New -> Contacted -> Qualified -> Proposal
      await request(app)
        .put(`/api/leads/${leadA1.id}`)
        .set('Authorization', `Bearer ${repA1Token}`)
        .send({ status: 'Contacted' })
        .expect(200);

      await request(app)
        .put(`/api/leads/${leadA1.id}`)
        .set('Authorization', `Bearer ${repA1Token}`)
        .send({ status: 'Qualified' })
        .expect(200);

      await request(app)
        .put(`/api/leads/${leadA1.id}`)
        .set('Authorization', `Bearer ${repA1Token}`)
        .send({ status: 'Proposal' })
        .expect(200);

      // Concurrent status updates from Proposal: one moves to Negotiation, one moves to Lost -> one 200, one 409
      const [cRes1, cRes2] = await Promise.all([
        request(app)
          .put(`/api/leads/${leadA1.id}`)
          .set('Authorization', `Bearer ${repA1Token}`)
          .send({ status: 'Negotiation' }),
        request(app)
          .put(`/api/leads/${leadA1.id}`)
          .set('Authorization', `Bearer ${managerAToken}`)
          .send({ status: 'Lost' }),
      ]);
      const statuses = [cRes1.status, cRes2.status].sort();
      expect(statuses).toEqual([200, 409]);

      // Fetch current state; if Lost, reopen as Manager A; if Negotiation, move to Converted
      const currentRes = await request(app)
        .get(`/api/leads/${leadA1.id}`)
        .set('Authorization', `Bearer ${managerAToken}`);
      expect(currentRes.status).toBe(200);
      if (currentRes.body.data.lead.status === 'Lost') {
        expect(currentRes.body.data.lead.closedAt).toBeTruthy();
        const reopen = await request(app)
          .put(`/api/leads/${leadA1.id}`)
          .set('Authorization', `Bearer ${managerAToken}`)
          .send({ status: 'Qualified' });
        expect(reopen.status).toBe(200);
        expect(reopen.body.data.lead.closedAt).toBeNull();
        await request(app)
          .put(`/api/leads/${leadA1.id}`)
          .set('Authorization', `Bearer ${repA1Token}`)
          .send({ status: 'Proposal' })
          .expect(200);
      }

      // Convert leadA1 -> sets convertedAt & closedAt
      const converted = await request(app)
        .put(`/api/leads/${leadA1.id}`)
        .set('Authorization', `Bearer ${repA1Token}`)
        .send({ status: 'Converted' });
      expect(converted.status).toBe(200);
      expect(converted.body.data.lead.convertedAt).toBeTruthy();
      expect(converted.body.data.lead.closedAt).toBeTruthy();

      // Converted is strictly terminal even for Admin -> 400
      const afterConvert = await request(app)
        .put(`/api/leads/${leadA1.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'Lost' });
      expect(afterConvert.status).toBe(400);

      // Converted lead cannot be deleted -> 409
      const delConverted = await request(app)
        .delete(`/api/leads/${leadA1.id}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(delConverted.status).toBe(409);

      // Create second lead to test Lost reopening by Rep (403) vs Manager (200)
      const lostCreate = await request(app)
        .post('/api/leads')
        .set('Authorization', `Bearer ${repA1Token}`)
        .send({
          title: `${runPrefix} Lost Reopen Test`,
          companyId: companyA1._id,
          contactId: contactA1.id,
          estimatedValue: '50000.00',
        });
      expect(lostCreate.status).toBe(201);
      leadLost = lostCreate.body.data.lead;
      ownedLeadIds.add(leadLost.id);

      await request(app)
        .put(`/api/leads/${leadLost.id}`)
        .set('Authorization', `Bearer ${repA1Token}`)
        .send({ status: 'Lost' })
        .expect(200);

      // Sales Rep cannot reopen Lost lead -> 403
      const repReopen = await request(app)
        .put(`/api/leads/${leadLost.id}`)
        .set('Authorization', `Bearer ${repA1Token}`)
        .send({ status: 'Qualified' });
      expect(repReopen.status).toBe(403);

      // Sales Manager A reopens Lost lead -> 200
      const mgrReopen = await request(app)
        .put(`/api/leads/${leadLost.id}`)
        .set('Authorization', `Bearer ${managerAToken}`)
        .send({ status: 'Qualified' });
      expect(mgrReopen.status).toBe(200);
      expect(mgrReopen.body.data.lead.closedAt).toBeNull();
    });

    it('enforces team reassignment, cross-team access, notes author integrity, and AUTH-03 user deletion guards', async () => {
      // Manager A reassigns leadLost from repA1 -> repA2 (same team) -> 200
      const reassignSameTeam = await request(app)
        .patch(`/api/leads/${leadLost.id}/assign`)
        .set('Authorization', `Bearer ${managerAToken}`)
        .send({ assignedTo: repA2._id.toString() });
      expect(reassignSameTeam.status).toBe(200);
      expect(reassignSameTeam.body.data.lead.assignedTo).toBe(repA2._id.toString());

      // Manager A cannot reassign to repB1 (Manager B team) -> 403
      const reassignCrossTeam = await request(app)
        .patch(`/api/leads/${leadLost.id}/assign`)
        .set('Authorization', `Bearer ${managerAToken}`)
        .send({ assignedTo: repB1._id.toString() });
      expect(reassignCrossTeam.status).toBe(403);

      // Manager B & Rep B1 cannot read leadLost -> 403
      const mgrBRead = await request(app)
        .get(`/api/leads/${leadLost.id}`)
        .set('Authorization', `Bearer ${managerBToken}`);
      expect(mgrBRead.status).toBe(403);

      const repB1Read = await request(app)
        .get(`/api/leads/${leadLost.id}`)
        .set('Authorization', `Bearer ${repB1Token}`);
      expect(repB1Read.status).toBe(403);

      // Note author integrity + AUTH-03 deletion guard for note author
      const noteAuthorToken = await loginAs(noteOnlyUser.email);
      const noteRes = await request(app)
        .post(`/api/leads/${leadLost.id}/notes`)
        .set('Authorization', `Bearer ${noteAuthorToken}`)
        .send({ text: 'Executive sponsor review note.' });
      expect(noteRes.status).toBe(201);
      const addedNote = noteRes.body.data.lead.notes.at(-1);
      expect(addedNote.createdBy.id).toBe(noteOnlyUser._id.toString());

      // Attempting to delete noteOnlyUser must fail with 409 RESOURCE_IN_USE (AUTH-03)
      const delNoteAuthor = await request(app)
        .delete(`/api/users/${noteOnlyUser._id}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(delNoteAuthor.status).toBe(409);
      expect(delNoteAuthor.body.error.code).toBe('RESOURCE_IN_USE');

      // Marketing Manager denied all leads endpoints -> 403
      const mktLeads = await request(app)
        .get('/api/leads')
        .set('Authorization', `Bearer ${marketingToken}`);
      expect(mktLeads.status).toBe(403);
    });

    it('enforces REL-01 (concurrent contact delete/move vs lead creation) and REL-02 (concurrent lead reassignment vs update)', async () => {
      // REL-01a: Concurrent deleteContact vs createLead on an unreferenced contact
      const tempContactRes = await request(app)
        .post('/api/contacts')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          firstName: 'Temp',
          lastName: 'DeleteRace',
          email: `temp.del.${runPrefix}@zaveri.in`,
          phone: '+91 98200 55551',
          designation: 'Buyer',
          companyId: companyA1._id,
        });
      expect(tempContactRes.status).toBe(201);
      const tempContactId = tempContactRes.body.data.contact.id;
      ownedContactIds.add(tempContactId);

      const [delRaceRes, leadRaceRes] = await Promise.all([
        request(app)
          .delete(`/api/contacts/${tempContactId}`)
          .set('Authorization', `Bearer ${adminToken}`),
        request(app)
          .post('/api/leads')
          .set('Authorization', `Bearer ${repA1Token}`)
          .send({
            title: `${runPrefix} REL01 Delete Race Lead`,
            companyId: companyA1._id,
            contactId: tempContactId,
            estimatedValue: '75000.00',
          }),
      ]);

      if (leadRaceRes.status === 201) {
        ownedLeadIds.add(leadRaceRes.body.data.lead.id);
        expect(delRaceRes.status).toBe(409);
        expect(delRaceRes.body.error.code).toBe('RESOURCE_IN_USE');
      } else {
        expect(delRaceRes.status).toBe(200);
        expect([404, 409]).toContain(leadRaceRes.status);
      }

      // REL-01b: Concurrent updateContact (move companyId) vs createLead
      const moveContactRes = await request(app)
        .post('/api/contacts')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          firstName: 'Temp',
          lastName: 'MoveRace',
          email: `temp.move.${runPrefix}@zaveri.in`,
          phone: '+91 98200 55552',
          designation: 'Buyer',
          companyId: companyA1._id,
        });
      expect(moveContactRes.status).toBe(201);
      const moveContactId = moveContactRes.body.data.contact.id;
      ownedContactIds.add(moveContactId);

      const [moveRaceRes, leadMoveRaceRes] = await Promise.all([
        request(app)
          .put(`/api/contacts/${moveContactId}`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ companyId: companyB1._id }),
        request(app)
          .post('/api/leads')
          .set('Authorization', `Bearer ${repA1Token}`)
          .send({
            title: `${runPrefix} REL01 Move Race Lead`,
            companyId: companyA1._id,
            contactId: moveContactId,
            estimatedValue: '85000.00',
          }),
      ]);

      if (leadMoveRaceRes.status === 201) {
        ownedLeadIds.add(leadMoveRaceRes.body.data.lead.id);
        expect(moveRaceRes.status).toBe(409);
        expect(moveRaceRes.body.error.code).toBe('RESOURCE_IN_USE');
        expect(leadMoveRaceRes.body.data.lead.companyId).toBe(companyA1._id);
      } else {
        expect(moveRaceRes.status).toBe(200);
        expect(leadMoveRaceRes.status).toBe(400);
        expect(leadMoveRaceRes.body.error.code).toBe('CONTACT_COMPANY_MISMATCH');
      }

      // REL-02: Concurrent lead reassignment (repA1 -> repB1 by Admin) vs updateLead by repA1
      const rel02LeadRes = await request(app)
        .post('/api/leads')
        .set('Authorization', `Bearer ${repA1Token}`)
        .send({
          title: `${runPrefix} REL02 Reassign Race`,
          companyId: companyA1._id,
          contactId: contactA1.id,
          estimatedValue: '125000.00',
        });
      expect(rel02LeadRes.status).toBe(201);
      const rel02LeadId = rel02LeadRes.body.data.lead.id;
      ownedLeadIds.add(rel02LeadId);

      const [assignRaceRes, updateRaceRes] = await Promise.all([
        request(app)
          .patch(`/api/leads/${rel02LeadId}/assign`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ assignedTo: repB1._id.toString() }),
        request(app)
          .put(`/api/leads/${rel02LeadId}`)
          .set('Authorization', `Bearer ${repA1Token}`)
          .send({ title: `${runPrefix} Stale RepA1 Write` }),
      ]);

      expect(assignRaceRes.status).toBe(200);
      if (updateRaceRes.status === 200) {
        // Update committed before reassignment; verify subsequent write by repA1 is denied (403)
        const postReassignUpdate = await request(app)
          .put(`/api/leads/${rel02LeadId}`)
          .set('Authorization', `Bearer ${repA1Token}`)
          .send({ title: `${runPrefix} Post-Reassign Denied` });
        expect(postReassignUpdate.status).toBe(403);
      } else {
        // Reassignment committed first; stale update by repA1 was blocked (403 or 409)
        expect([403, 409]).toContain(updateRaceRes.status);
        const verifyLead = await request(app)
          .get(`/api/leads/${rel02LeadId}`)
          .set('Authorization', `Bearer ${adminToken}`);
        expect(verifyLead.status).toBe(200);
        expect(verifyLead.body.data.lead.title).toBe(`${runPrefix} REL02 Reassign Race`);
      }

      // MP-059-F04: GET /api/leads/kanban returns 7 stages with bounded items, full-dataset totals, and RBAC
      const kanbanAdminRes = await request(app)
        .get('/api/leads/kanban?perStageLimit=1')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(kanbanAdminRes.status).toBe(200);
      expect(Object.keys(kanbanAdminRes.body.data.stages)).toEqual([
        'New',
        'Contacted',
        'Qualified',
        'Proposal',
        'Negotiation',
        'Converted',
        'Lost',
      ]);
      expect(kanbanAdminRes.body.data.stages.New.limit).toBe(1);
      expect(kanbanAdminRes.body.data.stages.New.items.length).toBeLessThanOrEqual(1);
      expect(typeof kanbanAdminRes.body.data.stages.New.total).toBe('number');
      expect(kanbanAdminRes.body.data.stages.New.totalValue).toMatch(/^\d+\.\d{2}$/);

      const kanbanMarketingRes = await request(app)
        .get('/api/leads/kanban')
        .set('Authorization', `Bearer ${marketingToken}`);
      expect(kanbanMarketingRes.status).toBe(403);
    });
  });
});
