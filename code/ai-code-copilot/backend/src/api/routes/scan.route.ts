import { Router } from 'express';
import { ScanController } from '../controllers/scan.controller';

const router = Router();
const scanController = new ScanController();

// POST /api/scan - Scan files for issues
router.post('/', async (req, res) => {
  await scanController.scanFiles(req, res);
});

// POST /api/scan/directory/:path - Scan specific directory
router.post('/directory/:path', async (req, res) => {
  await scanController.scanDirectory(req, res);
});

// GET /api/scan/status - Get scan status
router.get('/status', (_req, res) => {
  res.json({
    status: 'ready',
    supportedFileTypes: ['html', 'jsx', 'tsx', 'css'],
    maxFiles: 200,
    maxFileSize: '10MB',
    cacheEnabled: true
  });
});

export default router;