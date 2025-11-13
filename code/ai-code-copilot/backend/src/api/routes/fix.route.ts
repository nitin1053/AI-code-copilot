import { Router } from 'express';
import { FixController } from '../controllers/fix.controller';

const router = Router();
const fixController = new FixController();

// POST /api/fix/generate - Generate fix suggestions
router.post('/generate', async (req, res) => {
  await fixController.generateFixes(req, res);
});

// POST /api/fix/apply - Apply fixes to files
router.post('/apply', async (req, res) => {
  await fixController.applyFixes(req, res);
});

// POST /api/fix/preview - Preview fixes without applying
router.post('/preview', async (req, res) => {
  await fixController.previewFixes(req, res);
});

export default router;