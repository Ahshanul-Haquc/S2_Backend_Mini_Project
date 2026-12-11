import { Request, Response } from 'express';
import { matchedData } from 'express-validator';
import { authService } from './auth.service';
import { LoginInput, RegisterInput } from './auth.types';

class AuthController {
    register = async (req: Request, res: Response): Promise<void> => {
        const input = matchedData<RegisterInput>(req, { locations: ['body'] });
        const result = await authService.register(input, req.traceId);
        res.status(201).json({ success: true, data: result });
    };

    login = async (req: Request, res: Response): Promise<void> => {
        const input = matchedData<LoginInput>(req, { locations: ['body'] });
        const result = await authService.login(input, req.traceId);
        res.json({ success: true, data: result });
    };
}

export const authController = new AuthController();