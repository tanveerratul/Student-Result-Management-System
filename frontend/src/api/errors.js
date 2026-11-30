export function errorText(err) {
  const data = err.response?.data;
  if (data?.message) return data.message;
  if (data?.errors) return Object.values(data.errors).flat().join(" ");
  if (!err.response) return "Cannot reach the server. Is the API running?";
  return "Something went wrong.";
}