export function validatePassword(password: string, email?: string): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (password.length < 8) errors.push("Minimum 8 characters required");
  if (!/[A-Z]/.test(password)) errors.push("At least 1 uppercase letter required");
  if (!/[0-9]/.test(password)) errors.push("At least 1 number required");
  if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) errors.push("At least 1 special character required");
  if (email && password.toLowerCase() === email.toLowerCase()) errors.push("Password cannot be same as email");

  return { valid: errors.length === 0, errors };
}
