const BASE = "/api";

class ApiClient {
  private getToken(): string | null {
    return localStorage.getItem("token");
  }

  private async request<T>(method: string, path: string, body?: any, params?: Record<string, string>): Promise<T> {
    const url = new URL(`${BASE}${path}`, window.location.origin);
    if (params) {
      Object.entries(params).forEach(([k, v]) => {
        if (v) url.searchParams.set(k, v);
      });
    }

    const headers: Record<string, string> = { "Content-Type": "application/json" };
    const token = this.getToken();
    if (token) headers["Authorization"] = `Bearer ${token}`;

    const res = await fetch(url.toString(), {
      method,
      headers,
      credentials: "include",
      body: body ? JSON.stringify(body) : undefined,
    });

    const data = await res.json();

    if (!res.ok) {
      // Handle 401 — token expired
      if (res.status === 401) {
        const refreshed = await this.tryRefresh();
        if (refreshed) {
          // Retry once
          headers["Authorization"] = `Bearer ${this.getToken()}`;
          const retry = await fetch(url.toString(), { method, headers, credentials: "include", body: body ? JSON.stringify(body) : undefined });
          const retryData = await retry.json();
          if (!retry.ok) throw new ApiError(retry.status, retryData.message, retryData.errors);
          return retryData.data ?? retryData;
        }
        // Refresh failed — force logout
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        window.location.href = "/login";
      }
      throw new ApiError(res.status, data.message, data.errors);
    }

    return data.data ?? data;
  }

  private async tryRefresh(): Promise<boolean> {
    try {
      const res = await fetch(`${BASE}/auth/refresh`, { method: "POST", credentials: "include" });
      if (!res.ok) return false;
      const data = await res.json();
      if (data.data?.accessToken) {
        localStorage.setItem("token", data.data.accessToken);
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }

  // ── Auth ──
  async login(email: string, password: string) {
    return this.request<any>("POST", "/auth/login", { email, password });
  }

  async seed(name: string, email: string, password: string) {
    return this.request<any>("POST", "/auth/seed", { name, email, password });
  }

  async changePassword(currentPassword: string, newPassword: string, confirmPassword: string) {
    return this.request<any>("POST", "/auth/change-password", { currentPassword, newPassword, confirmPassword });
  }

  async forgotPassword(email: string) {
    return this.request<any>("POST", "/auth/forgot-password", { email });
  }

  async resetPassword(token: string, newPassword: string, confirmPassword: string) {
    return this.request<any>("POST", "/auth/reset-password", { token, newPassword, confirmPassword });
  }

  async logout() {
    return this.request<any>("POST", "/auth/logout");
  }

  // ── Audit Logs ──
  async getAuditLogs(params?: Record<string, string>) {
    return this.request<any>("GET", "/audit-logs", undefined, params);
  }

  // ── AI Chatbot ──
  async aiChat(message: string, history?: { role: string; content: string }[]) {
    return this.request<any>("POST", "/ai/chat", { message, history });
  }

  async aiQuickAction(action: string) {
    return this.request<any>("POST", "/ai/quick-action", { action });
  }

  // ── Dashboard ──
  async getDashboard() {
    return this.request<any>("GET", "/dashboard");
  }

  // ── Profile ──
  async getProfile() {
    return this.request<any>("GET", "/profile");
  }

  async getUserProfile(userId: string) {
    return this.request<any>("GET", `/profile/${userId}`);
  }

  async updateProfile(data: { name?: string; bio?: string; location?: string; timezone?: string; skills?: string[]; links?: { github?: string; linkedin?: string; website?: string }; preferences?: Record<string, any> }) {
    return this.request<any>("PATCH", "/profile", data);
  }

  // ── Projects ──
  async getProjects(params?: Record<string, string>) {
    return this.request<any>("GET", "/projects", undefined, params);
  }

  async getProject(id: string) {
    return this.request<any>("GET", `/projects/${id}`);
  }

  async createProject(data: { name: string; key: string; description?: string; color?: string; lead?: string; startDate?: string; endDate?: string; tags?: string[] }) {
    return this.request<any>("POST", "/projects", data);
  }

  async updateProject(id: string, data: { name?: string; description?: string; status?: string; color?: string; lead?: string | null; startDate?: string | null; endDate?: string | null; tags?: string[] }) {
    return this.request<any>("PATCH", `/projects/${id}`, data);
  }

  async deleteProject(id: string) {
    return this.request<any>("DELETE", `/projects/${id}`);
  }

  async getProjectAnalytics(projectId: string) {
    return this.request<any>("GET", `/projects/${projectId}/analytics`);
  }

  async getProjectMembers(projectId: string) {
    return this.request<any>("GET", `/projects/${projectId}/members`);
  }

  async assignProjectMember(projectId: string, userId: string) {
    return this.request<any>("POST", `/projects/${projectId}/members`, { userId });
  }

  async removeProjectMember(projectId: string, userId: string) {
    return this.request<any>("DELETE", `/projects/${projectId}/members/${userId}`);
  }

  // ── Users ──
  async getUsers(params?: Record<string, string>) {
    return this.request<any>("GET", "/users", undefined, params);
  }

  async inviteUser(data: { name: string; email: string; role: string; position: string; projects?: string[] }) {
    return this.request<any>("POST", "/users/invite", data);
  }

  async deactivateUser(id: string) {
    return this.request<any>("PATCH", `/users/${id}/deactivate`);
  }

  async activateUser(id: string) {
    return this.request<any>("PATCH", `/users/${id}/activate`);
  }

  // ── Bugs ──
  async getBugs(params?: Record<string, string>) {
    return this.request<any>("GET", "/bugs", undefined, params);
  }

  async getProjectBugs(projectId: string, params?: Record<string, string>) {
    return this.request<any>("GET", `/bugs/project/${projectId}`, undefined, params);
  }

  async createBug(data: any) {
    return this.request<any>("POST", "/bugs", data);
  }

  async updateBug(id: string, data: any) {
    return this.request<any>("PATCH", `/bugs/${id}`, data);
  }

  async getBug(id: string) {
    return this.request<any>("GET", `/bugs/${id}`);
  }

  async deleteBug(id: string) {
    return this.request<any>("DELETE", `/bugs/${id}`);
  }

  async addBugRemark(bugId: string, text: string) {
    return this.request<any>("POST", `/bugs/${bugId}/remarks`, { text });
  }

  async changeBugAssignee(bugId: string, assignee: string | null) {
    return this.request<any>("PATCH", `/bugs/${bugId}/assignee`, { assignee });
  }

  // ── Notifications ──
  async getNotifications(params?: Record<string, string>) {
    return this.request<any>("GET", "/notifications", undefined, params);
  }

  async getUnreadCount() {
    return this.request<any>("GET", "/notifications/unread-count");
  }

  async markNotificationRead(id: string) {
    return this.request<any>("PATCH", `/notifications/${id}/read`);
  }

  async markAllNotificationsRead() {
    return this.request<any>("PATCH", "/notifications/read-all");
  }

  async deleteNotification(id: string) {
    return this.request<any>("DELETE", `/notifications/${id}`);
  }

  async getBugActivities(bugId: string) {
    return this.request<any>("GET", `/bugs/${bugId}/activities`);
  }
}

export class ApiError extends Error {
  status: number;
  errors?: string[];

  constructor(status: number, message: string, errors?: string[]) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

export const api = new ApiClient();
