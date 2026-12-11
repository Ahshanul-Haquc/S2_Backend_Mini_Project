import { Request, Response } from 'express';
import { matchedData } from 'express-validator';
import { registrationService } from './registration.service';
import { Category, RegistrationInput } from './registration.types';

// controller শুধু request পড়ে, service ডাকে, response পাঠায়
class RegistrationController {
    getAll = async (req: Request, res: Response): Promise<void> => {
        const { category } = matchedData<{ category?: Category }>(req, {
            locations: ['query'],
        });
        const data = await registrationService.getAll(category ?? null, req.traceId);
        res.json({ success: true, count: data.length, data });
    };

    getById = async (req: Request, res: Response): Promise<void> => {
        const data = await registrationService.getById(Number(req.params.id), req.traceId);
        res.json({ success: true, data });
    };

    create = async (req: Request, res: Response): Promise<void> => {
        const input = matchedData<RegistrationInput>(req, { locations: ['body'] });
        const data = await registrationService.create(input, req.traceId);
        res.status(201).json({ success: true, data });
    };

    update = async (req: Request, res: Response): Promise<void> => {
        const input = matchedData<RegistrationInput>(req, { locations: ['body'] });
        const data = await registrationService.update(
            Number(req.params.id),
            input,
            req.traceId,
        );
        res.json({ success: true, data });
    };

    remove = async (req: Request, res: Response): Promise<void> => {
        await registrationService.remove(Number(req.params.id), req.traceId);
        res.json({ success: true, message: 'Registration deleted' });
    };
}

export const registrationController = new RegistrationController();