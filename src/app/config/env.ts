const env = {
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL,
  razorpayKeyId: (import.meta.env.VITE_RAZORPAY_KEY_ID ?? "").trim(),
  razorpayTestUrl: (import.meta.env.VITE_RAZORPAY_TEST_URL ?? "").trim(),
};

if (!env.apiBaseUrl) {
  throw new Error("VITE_API_BASE_URL is not configured");
}

export default env;
