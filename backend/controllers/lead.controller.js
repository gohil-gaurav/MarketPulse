import {
  addLeadNote,
  assignLead,
  convertEnquiryToLead,
  createLead,
  deleteLead,
  getLeadById,
  listLeads,
  listLeadsKanban,
  updateLead,
} from '../services/lead.service.js';
import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';

export const listLeadsController = asyncHandler(async (req, res) => {
  const result = await listLeads({
    actor: req.user,
    query: req.validatedQuery || req.query,
  });
  sendSuccess(res, { leads: result.leads }, 200, result.meta);
});

export const listLeadsKanbanController = asyncHandler(async (req, res) => {
  const result = await listLeadsKanban({
    actor: req.user,
    query: req.validatedQuery || req.query,
  });
  sendSuccess(res, { stages: result.stages }, 200, result.meta);
});

export const getLeadByIdController = asyncHandler(async (req, res) => {
  const result = await getLeadById({
    actor: req.user,
    leadId: req.params.id,
  });
  sendSuccess(res, result, 200);
});

export const createLeadController = asyncHandler(async (req, res) => {
  const result = await createLead({
    actor: req.user,
    payload: req.body,
  });
  sendSuccess(res, result, 201);
});

export const updateLeadController = asyncHandler(async (req, res) => {
  const result = await updateLead({
    actor: req.user,
    leadId: req.params.id,
    payload: req.body,
  });
  sendSuccess(res, result, 200);
});

export const assignLeadController = asyncHandler(async (req, res) => {
  const result = await assignLead({
    actor: req.user,
    leadId: req.params.id,
    assignedTo: req.body.assignedTo,
  });
  sendSuccess(res, result, 200);
});

export const addLeadNoteController = asyncHandler(async (req, res) => {
  const result = await addLeadNote({
    actor: req.user,
    leadId: req.params.id,
    text: req.body.text,
  });
  sendSuccess(res, result, 201);
});

export const deleteLeadController = asyncHandler(async (req, res) => {
  const result = await deleteLead({
    actor: req.user,
    leadId: req.params.id,
  });
  sendSuccess(res, result, 200);
});

export const convertEnquiryToLeadController = asyncHandler(async (req, res) => {
  const result = await convertEnquiryToLead({
    actor: req.user,
    activityId: req.params.activityId,
    payload: req.validatedBody || req.body,
  });
  sendSuccess(res, result, 201);
});
