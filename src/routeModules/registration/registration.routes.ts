import { Router } from 'express';
import asyncHandler from 'express-async-handler';
import { enforcePermission } from '../../middlewares/enforcePermission';
import { validate } from '../../middlewares/validate';
import { registrationController } from './registration.controller';
import {
    idParamValidator,
    listValidators,
    registrationBodyValidators,
} from './registration.validators';

const router = Router();

router.get(
    '/',
    enforcePermission('registrations', 'read'),
    listValidators,
    validate,
    asyncHandler(registrationController.getAll),
);

router.get(
    '/:id',
    enforcePermission('registrations', 'read'),
    idParamValidator,
    validate,
    asyncHandler(registrationController.getById),
);

router.post(
    '/',
    enforcePermission('registrations', 'create'),
    registrationBodyValidators,
    validate,
    asyncHandler(registrationController.create),
);

router.put(
    '/:id',
    enforcePermission('registrations', 'update'),
    idParamValidator,
    registrationBodyValidators,
    validate,
    asyncHandler(registrationController.update),
);

router.delete(
    '/:id',
    enforcePermission('registrations', 'delete'),
    idParamValidator,
    validate,
    asyncHandler(registrationController.remove),
);

export default router;