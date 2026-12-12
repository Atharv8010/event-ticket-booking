import { Request, Response } from "express";
import { login } from "../services/auth.service";
import { InvalidCredentialsError } from "../errors/InvalidCredentialsError";

export async function loginController(req: Request, res: Response) {
  try {
    const { email, password } = req.body;

    // Input validation
    if (!email || !password) {
      return res.status(400).json({
        message: "Email and password are required",
      });
    }

    const token = await login(email, password);

    return res.status(200).json({ token });
  } catch (error) {
    if (error instanceof InvalidCredentialsError) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    return res.status(500).json({
      message: "Internal server error",
    });
  }
}

import { register } from "../services/auth.service";
import { EmailAlreadyExistsError } from "../errors/EmailAlreadyExistsError";

export async function registerController(req: Request, res: Response) {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        message: "Name, email and password are required",
      });
    }

    const user = await register(name, email, password);

    return res.status(201).json(user);
  } catch (error) {
    if (error instanceof EmailAlreadyExistsError) {
      return res.status(409).json({
        message: "Email already registered",
      });
    }

    return res.status(500).json({
      message: "Internal server error",
    });
  }
}