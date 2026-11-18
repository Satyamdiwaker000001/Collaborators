import { Router } from 'express';

const healthRouter = Router();

healthRouter.get('/', (_req, res) => {
  res.status(200).json({
    success: true,
    data: {
      status: 'ok',
      service: 'collaborators-api',
      timestamp: new Date().toISOString(),
    },
  });
});

export default healthRouter;
