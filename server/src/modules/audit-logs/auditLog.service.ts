import { AuditLog } from "./auditLog.model";

interface LogEntry {
  action: string;
  actor: string;
  resource: string;
  resourceId?: string;
  resourceName?: string;
  project?: string;
  details?: string;
  ip?: string;
}

interface ListOptions {
  search?: string;
  action?: string;
  resource?: string;
  actor?: string;
  page?: number;
  limit?: number;
}

export class AuditLogService {
  // Called by other services — fire and forget
  static async log(entry: LogEntry) {
    try {
      await AuditLog.create(entry);
    } catch { /* never block caller */ }
  }

  static async list(opts: ListOptions = {}) {
    const { search, action, resource, actor, page = 1, limit = 20 } = opts;
    const skip = (page - 1) * limit;
    const filter: any = {};

    if (action && action !== "all") filter.action = action;
    if (resource && resource !== "all") filter.resource = resource;
    if (actor && actor !== "all") filter.actor = actor;

    if (search && search.trim()) {
      const q = search.trim();
      filter.$or = [
        { details: { $regex: q, $options: "i" } },
        { resourceName: { $regex: q, $options: "i" } },
        { project: { $regex: q, $options: "i" } },
      ];
    }

    const [logs, total] = await Promise.all([
      AuditLog.find(filter)
        .populate("actor", "name email role")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      AuditLog.countDocuments(filter),
    ]);

    return {
      items: logs,
      pagination: {
        total, page, limit,
        totalPages: Math.ceil(total / limit),
        hasNext: page * limit < total,
        hasPrev: page > 1,
      },
    };
  }
}
