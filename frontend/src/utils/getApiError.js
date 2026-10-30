const messages = {
  400: "Dữ liệu không hợp lệ. Vui lòng kiểm tra lại.",
  401: "Phiên đăng nhập không hợp lệ hoặc đã hết hạn. Vui lòng đăng nhập lại.",
  403: "Bạn không có quyền thực hiện thao tác này.",
  404: "Không tìm thấy dữ liệu yêu cầu.",
  409: "Dữ liệu xung đột. Vui lòng tải lại trước khi thử lại.",
  429: "Quá nhiều yêu cầu. Vui lòng thử lại sau.",
};

export function getApiError(error) {
  const status = error.response?.status ?? 0;
  const data = error.response?.data;
  const errors =
    data?.errors && typeof data.errors === "object" ? data.errors : {};
  let message;
  if (error.code === "ERR_CANCELED") message = "Yêu cầu đã được hủy.";
  else if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT") {
    message = "Yêu cầu quá thời gian chờ. Vui lòng thử lại.";
  } else if (!error.response)
    message = "Không thể kết nối máy chủ. Vui lòng kiểm tra kết nối.";
  else if (status >= 500) message = "Máy chủ gặp sự cố. Vui lòng thử lại sau.";
  else
    message =
      (typeof data?.message === "string" && data.message) ||
      messages[status] ||
      "Yêu cầu không thành công.";
  return { status, message, errors, isCanceled: error.code === "ERR_CANCELED" };
}
