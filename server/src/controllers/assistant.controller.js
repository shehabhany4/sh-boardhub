import Workspace from '../models/Workspace.js';
import { makePlan } from '../assistant/llm.js';
import { applyPlan } from '../assistant/apply.js';
import { ApiError } from '../utils/ApiError.js';

export const plan = async (req, res) => {
  if (!process.env.LLM_API_KEY || !process.env.LLM_MODEL || !process.env.LLM_BASE_URL) {
    throw new ApiError(503, 'Assistant is not configured');
  }
  const owned = await Workspace.find({
    members: { $elemMatch: { user: req.user._id, role: 'owner' } },
  }).select('name');

  try {
    const result = await makePlan(req.body.message, owned.map((w) => w.name));
    res.json(result);
  } catch (err) {
    throw new ApiError(502, err.message);
  }
};

export const apply = async (req, res) => {
  const results = await applyPlan(req.user, req.body.steps);
  res.json({ results });
};