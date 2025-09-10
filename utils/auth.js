// utils/auth.js

// Mock credentials for testing
const MOCK_USERNAME = "testuser";
const MOCK_PASSWORD = "password123";

/**
 * Mock login function
 * @param {string} username
 * @param {string} password
 */
export const loginUser = async (username, password) => {
  // Simulate network delay
  await new Promise((resolve) => setTimeout(resolve, 500));

  const isUsernameValid = username.trim().toLowerCase() === MOCK_USERNAME;
  const isPasswordValid = password.trim() === MOCK_PASSWORD;

  if (isUsernameValid && isPasswordValid) {
    return {
      success: true,
      data: {
        token: "mock-token-123456",
        username: MOCK_USERNAME,
        email: "mockuser@example.com",
      },
    };
  } else {
    return {
      success: false,
      error: "Invalid username or password",
    };
  }
};