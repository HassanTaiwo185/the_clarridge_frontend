import api from "./axios";

export const registerUser = (data) => {
  return api.post("/users/register/", data);
};

export const verifyEmail = (data) => {
  return api.post("/users/verify-email/", data);
};

export const loginUser = (data) => {
  return api.post("/token/", data);
};
export const requestPasswordReset = (data) => {
  return api.post("/users/forgot-password/", data);
};

export const resetPassword = (data) => {
  return api.post("/users/reset-password/", data);
};
