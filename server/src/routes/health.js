import { Router } from 'express';

const router = Router();

// Quick check that the server is up. Useful for Docker and hosting platforms.
router.get('/', (req, res) => {
  res.json({ status: 'ok' });
});

export default router;
