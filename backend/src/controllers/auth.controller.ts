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