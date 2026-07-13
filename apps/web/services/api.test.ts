import { api, apiRequest, ApiError } from "./api";
import { useAuthStore } from "@/store/auth-store";

// Mock fetch globally
global.fetch = jest.fn();

// Mock useAuthStore
jest.mock("@/store/auth-store", () => ({
  useAuthStore: {
    getState: jest.fn(),
  },
}));

describe("api", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (useAuthStore.getState as jest.Mock).mockReturnValue({ accessToken: null });
  });

  // ============================================
  // ApiError class
  // ============================================
  describe("ApiError", () => {
    it("should create an ApiError with all properties", () => {
      const error = new ApiError(404, "Not found", "NotFoundError", "/api/test");

      expect(error.statusCode).toBe(404);
      expect(error.message).toBe("Not found");
      expect(error.error).toBe("NotFoundError");
      expect(error.path).toBe("/api/test");
      expect(error.name).toBe("ApiError");
      expect(error instanceof Error).toBe(true);
    });
  });

  // ============================================
  // apiRequest()
  // ============================================
  describe("apiRequest", () => {
    it("should make a successful GET request", async () => {
      const mockData = { id: "1", name: "Test" };
      (fetch as jest.Mock).mockResolvedValue({
        ok: true,
        headers: { get: () => "application/json" },
        json: () => Promise.resolve(mockData),
      });

      const result = await apiRequest("/test");

      expect(fetch).toHaveBeenCalledWith(
        "http://localhost:5001/api/v1/test",
        expect.objectContaining({
          headers: expect.objectContaining({
            "Content-Type": "application/json",
          }),
        }),
      );
      expect(result).toEqual(mockData);
    });

    it("should include Authorization header when accessToken exists", async () => {
      (useAuthStore.getState as jest.Mock).mockReturnValue({
        accessToken: "test-token",
      });
      (fetch as jest.Mock).mockResolvedValue({
        ok: true,
        headers: { get: () => "application/json" },
        json: () => Promise.resolve({}),
      });

      await apiRequest("/test");

      expect(fetch).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          headers: expect.objectContaining({
            Authorization: "Bearer test-token",
          }),
        }),
      );
    });

    it("should not include Authorization header when requireAuth is false", async () => {
      (useAuthStore.getState as jest.Mock).mockReturnValue({
        accessToken: "test-token",
      });
      (fetch as jest.Mock).mockResolvedValue({
        ok: true,
        headers: { get: () => "application/json" },
        json: () => Promise.resolve({}),
      });

      await apiRequest("/test", { requireAuth: false });

      const call = (fetch as jest.Mock).mock.calls[0];
      expect(call[1].headers).not.toHaveProperty("Authorization");
    });

    it("should merge custom headers", async () => {
      (fetch as jest.Mock).mockResolvedValue({
        ok: true,
        headers: { get: () => "application/json" },
        json: () => Promise.resolve({}),
      });

      await apiRequest("/test", {
        headers: { "X-Custom-Header": "value" },
      });

      expect(fetch).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          headers: expect.objectContaining({
            "Content-Type": "application/json",
            "X-Custom-Header": "value",
          }),
        }),
      );
    });

    it("should throw ApiError on non-ok response", async () => {
      (fetch as jest.Mock).mockResolvedValue({
        ok: false,
        status: 404,
        url: "http://localhost:5001/api/v1/test",
        json: () =>
          Promise.resolve({
            message: "Resource not found",
            error: "NotFoundError",
            path: "/api/v1/test",
          }),
      });

      await expect(apiRequest("/test")).rejects.toThrow(ApiError);
      await expect(apiRequest("/test")).rejects.toMatchObject({
        statusCode: 404,
        message: "Resource not found",
        error: "NotFoundError",
      });
    });

    it("should handle error response that fails to parse", async () => {
      (fetch as jest.Mock).mockResolvedValue({
        ok: false,
        status: 500,
        url: "http://localhost:5001/api/v1/test",
        json: () => Promise.reject(new Error("Invalid JSON")),
      });

      await expect(apiRequest("/test")).rejects.toMatchObject({
        statusCode: 500,
        message: "Error desconocido",
        error: "Unknown Error",
      });
    });

    it("should use fallback values when error has no message/error/path", async () => {
      (fetch as jest.Mock).mockResolvedValue({
        ok: false,
        status: 400,
        url: "http://localhost:5001/api/v1/test",
        json: () => Promise.resolve({}), // Error object without message, error, or path
      });

      await expect(apiRequest("/test")).rejects.toMatchObject({
        statusCode: 400,
        message: "Error desconocido",
        error: "Unknown Error",
        path: "http://localhost:5001/api/v1/test",
      });
    });

    it("should use error path when available", async () => {
      (fetch as jest.Mock).mockResolvedValue({
        ok: false,
        status: 404,
        url: "http://localhost:5001/api/v1/test",
        json: () => Promise.resolve({ message: "Not found", error: "NotFound", path: "/api/v1/custom" }),
      });

      await expect(apiRequest("/test")).rejects.toMatchObject({
        path: "/api/v1/custom",
      });
    });

    it("should return blob for application/octet-stream", async () => {
      const mockBlob = new Blob(["content"]);
      (fetch as jest.Mock).mockResolvedValue({
        ok: true,
        headers: { get: () => "application/octet-stream" },
        blob: () => Promise.resolve(mockBlob),
      });

      const result = await apiRequest("/download");

      expect(result).toBe(mockBlob);
    });

    it("should return blob for application/vnd.openxmlformats", async () => {
      const mockBlob = new Blob(["excel"]);
      (fetch as jest.Mock).mockResolvedValue({
        ok: true,
        headers: { get: () => "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" },
        blob: () => Promise.resolve(mockBlob),
      });

      const result = await apiRequest("/excel");

      expect(result).toBe(mockBlob);
    });

    it("should return blob for application/pdf", async () => {
      const mockBlob = new Blob(["pdf content"], { type: "application/pdf" });
      (fetch as jest.Mock).mockResolvedValue({
        ok: true,
        headers: { get: () => "application/pdf" },
        blob: () => Promise.resolve(mockBlob),
      });

      const result = await apiRequest("/pdf");

      expect(result).toBe(mockBlob);
    });

    it("should return null for non-JSON, non-blob responses", async () => {
      (fetch as jest.Mock).mockResolvedValue({
        ok: true,
        headers: { get: () => "text/plain" },
      });

      const result = await apiRequest("/test");

      expect(result).toBeNull();
    });
  });

  // ============================================
  // api.get()
  // ============================================
  describe("api.get", () => {
    it("should make GET request", async () => {
      (fetch as jest.Mock).mockResolvedValue({
        ok: true,
        headers: { get: () => "application/json" },
        json: () => Promise.resolve({ data: "test" }),
      });

      await api.get("/test");

      expect(fetch).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ method: "GET" }),
      );
    });
  });

  // ============================================
  // api.post()
  // ============================================
  describe("api.post", () => {
    it("should make POST request with data", async () => {
      (fetch as jest.Mock).mockResolvedValue({
        ok: true,
        headers: { get: () => "application/json" },
        json: () => Promise.resolve({ id: "1" }),
      });

      await api.post("/test", { name: "Test" });

      expect(fetch).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({ name: "Test" }),
        }),
      );
    });

    it("should make POST request without data", async () => {
      (fetch as jest.Mock).mockResolvedValue({
        ok: true,
        headers: { get: () => "application/json" },
        json: () => Promise.resolve({}),
      });

      await api.post("/test");

      expect(fetch).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          method: "POST",
          body: undefined,
        }),
      );
    });
  });

  // ============================================
  // api.put()
  // ============================================
  describe("api.put", () => {
    it("should make PUT request with data", async () => {
      (fetch as jest.Mock).mockResolvedValue({
        ok: true,
        headers: { get: () => "application/json" },
        json: () => Promise.resolve({}),
      });

      await api.put("/test/1", { name: "Updated" });

      expect(fetch).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          method: "PUT",
          body: JSON.stringify({ name: "Updated" }),
        }),
      );
    });
  });

  // ============================================
  // api.patch()
  // ============================================
  describe("api.patch", () => {
    it("should make PATCH request with data", async () => {
      (fetch as jest.Mock).mockResolvedValue({
        ok: true,
        headers: { get: () => "application/json" },
        json: () => Promise.resolve({}),
      });

      await api.patch("/test/1", { status: "active" });

      expect(fetch).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          method: "PATCH",
          body: JSON.stringify({ status: "active" }),
        }),
      );
    });
  });

  // ============================================
  // api.delete()
  // ============================================
  describe("api.delete", () => {
    it("should make DELETE request", async () => {
      (fetch as jest.Mock).mockResolvedValue({
        ok: true,
        headers: { get: () => null },
      });

      await api.delete("/test/1");

      expect(fetch).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ method: "DELETE" }),
      );
    });
  });

  // ============================================
  // api.upload()
  // ============================================
  describe("api.upload", () => {
    it("should upload FormData", async () => {
      const formData = new FormData();
      formData.append("file", new Blob(["content"]), "test.txt");

      (fetch as jest.Mock).mockResolvedValue({
        ok: true,
        headers: { get: () => "application/json" },
        json: () => Promise.resolve({ uploaded: true }),
      });

      const result = await api.upload("/upload", formData);

      expect(fetch).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          method: "POST",
          body: formData,
        }),
      );
      expect(result).toEqual({ uploaded: true });
    });

    it("should include Authorization header for upload", async () => {
      (useAuthStore.getState as jest.Mock).mockReturnValue({
        accessToken: "upload-token",
      });

      const formData = new FormData();
      (fetch as jest.Mock).mockResolvedValue({
        ok: true,
        headers: { get: () => "application/json" },
        json: () => Promise.resolve({}),
      });

      await api.upload("/upload", formData);

      expect(fetch).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          headers: expect.objectContaining({
            Authorization: "Bearer upload-token",
          }),
        }),
      );
    });

    it("should not include Authorization header when requireAuth is false", async () => {
      (useAuthStore.getState as jest.Mock).mockReturnValue({
        accessToken: "token",
      });

      const formData = new FormData();
      (fetch as jest.Mock).mockResolvedValue({
        ok: true,
        headers: { get: () => "application/json" },
        json: () => Promise.resolve({}),
      });

      await api.upload("/upload", formData, { requireAuth: false });

      const call = (fetch as jest.Mock).mock.calls[0];
      expect(call[1].headers).not.toHaveProperty("Authorization");
    });
  });

  // ============================================
  // api.download()
  // ============================================
  describe("api.download", () => {
    it("should download file as Blob", async () => {
      const mockBlob = new Blob(["file content"]);
      (fetch as jest.Mock).mockResolvedValue({
        ok: true,
        headers: { get: () => "application/pdf" },
        blob: () => Promise.resolve(mockBlob),
      });

      const result = await api.download("/download/file.pdf");

      expect(fetch).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ method: "GET" }),
      );
      expect(result).toBe(mockBlob);
    });
  });
});
