import { api } from "./client";

export const registerUser = (
  name: string,
  email: string,
  password: string
) =>
  api("/api/auth/register", {
    method: "POST",
    body: JSON.stringify({ name, email, password }),
  });

export const loginUser = (email: string, password: string) =>
  api<{ token: string }>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });