export const validUser = {
  username: process.env.TEST_USERNAME ?? 'testuser',
  password: process.env.TEST_PASSWORD ?? 'password123',
};

export const shippingAddress = {
  fullName: 'Jane Doe',
  address: '123 Main St',
  city: 'Springfield',
  postalCode: '12345',
  country: 'United States',
};
