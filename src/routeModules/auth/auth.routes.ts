import { Router } from 'express';
import asyncHandler from 'express-async-handler';
import { validate } from '../../middlewares/validate';
import { authController } from './auth.controller';
import { loginValidators, registerValidators } from './auth.validators';

const router = Router();

router.post('/register', registerValidators, validate, asyncHandler(authController.register));
router.post('/login', loginValidators, validate, asyncHandler(authController.login));

export default router;