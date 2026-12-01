const BASE_URL = import.meta.env.VITE_BASE_URL;

export const getPayments = async (userId, role) => {
  try {
    const params = new URLSearchParams();
    if (userId != null && userId !== "") params.append("user_id", userId);
    if (role != null && role !== "") params.append("role", role);
    const res = await fetch(
      `${BASE_URL}/payment/manage_invoice?${params.toString()}`,
      {
        method: "GET",
        headers: { "Content-Type": "application/json" },
      },
    );
    const result = await res.json();
    if (res.ok && result?.success) {
      return result.data || [];
    }
  } catch (e) {}
  return [];
};

export const getPendingPayments = async (userId, role, search) => {
  try {
    const params = new URLSearchParams();
    if (userId != null && userId !== "") params.append("user_id", userId);
    if (role != null && role !== "") params.append("role", role);
    if (search != null && search !== "") params.append("search", search);
    const res = await fetch(
      `${BASE_URL}/payment/pending_payments?${params.toString()}`,
      {
        method: "GET",
        headers: { "Content-Type": "application/json" },
      },
    );
    const result = await res.json();
    if (res.ok && result?.success) {
      return result.data || [];
    }
  } catch (e) {}
  return [];
};
