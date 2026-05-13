/**
 * 告警存储类
 * 基于SQLite实现告警数据的持久化存储
 */
const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

class AlertStorage {
  constructor(dbPath = null) {
    this.dbPath = dbPath || path.join(__dirname, '..', '..', 'data', 'alerts.db');
    this.db = null;
  }

  /**
   * 初始化数据库连接和表结构
   */
  init() {
    // 确保数据目录存在
    const dataDir = path.dirname(this.dbPath);
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }

    this.db = new Database(this.dbPath);

    // 创建告警表
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS alerts (
        id TEXT PRIMARY KEY,
        patient_id TEXT NOT NULL,
        patient_name TEXT,
        doctor_id TEXT NOT NULL,
        doctor_name TEXT,
        chapter_id TEXT NOT NULL,
        chapter_name TEXT,
        field_id TEXT NOT NULL,
        field_name TEXT,
        message TEXT,
        severity TEXT DEFAULT 'warning',
        status TEXT DEFAULT 'pending',
        created_at TEXT NOT NULL,
        acknowledged_at TEXT,
        acknowledged_by TEXT,
        escalated_at TEXT,
        department_id TEXT,
        department_name TEXT,
        visit_id TEXT
      )
    `);

    // 创建索引以提升查询性能
    this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_alerts_status ON alerts(status);
      CREATE INDEX IF NOT EXISTS idx_alerts_created_at ON alerts(created_at);
      CREATE INDEX IF NOT EXISTS idx_alerts_department_id ON alerts(department_id);
      CREATE INDEX IF NOT EXISTS idx_alerts_doctor_id ON alerts(doctor_id);
    `);

    return this;
  }

  /**
   * 创建告警
   * @param {Object} alertData - 告警数据
   * @returns {Object} 创建的告警对象
   */
  createAlert(alertData) {
    const stmt = this.db.prepare(`
      INSERT INTO alerts (
        id, patient_id, patient_name, doctor_id, doctor_name,
        chapter_id, chapter_name, field_id, field_name,
        message, severity, status, created_at,
        acknowledged_at, acknowledged_by, escalated_at,
        department_id, department_name, visit_id
      ) VALUES (
        @id, @patient_id, @patient_name, @doctor_id, @doctor_name,
        @chapter_id, @chapter_name, @field_id, @field_name,
        @message, @severity, @status, @created_at,
        @acknowledged_at, @acknowledged_by, @escalated_at,
        @department_id, @department_name, @visit_id
      )
    `);

    const alert = {
      id: alertData.id,
      patient_id: alertData.patientId || '',
      patient_name: alertData.patientName || '',
      doctor_id: alertData.doctorId || '',
      doctor_name: alertData.doctorName || '',
      chapter_id: alertData.chapterId || '',
      chapter_name: alertData.chapterName || '',
      field_id: alertData.fieldId || '',
      field_name: alertData.fieldName || '',
      message: alertData.message || '',
      severity: alertData.severity || 'warning',
      status: alertData.status || 'pending',
      created_at: alertData.createdAt ? new Date(alertData.createdAt).toISOString() : new Date().toISOString(),
      acknowledged_at: alertData.acknowledgedAt ? new Date(alertData.acknowledgedAt).toISOString() : null,
      acknowledged_by: alertData.acknowledgedBy || null,
      escalated_at: alertData.escalatedAt ? new Date(alertData.escalatedAt).toISOString() : null,
      department_id: alertData.departmentId || '',
      department_name: alertData.departmentName || '',
      visit_id: alertData.visitId || ''
    };

    stmt.run(alert);
    return this._rowToAlert(alert);
  }

  /**
   * 查询告警列表
   * @param {Object} filters - 筛选条件
   * @returns {Array} 告警列表
   */
  getAlerts(filters = {}) {
    let sql = 'SELECT * FROM alerts WHERE 1=1';
    const params = {};

    if (filters.status) {
      sql += ' AND status = @status';
      params.status = filters.status;
    }

    if (filters.departmentId) {
      sql += ' AND department_id = @departmentId';
      params.departmentId = filters.departmentId;
    }

    if (filters.doctorId) {
      sql += ' AND doctor_id = @doctorId';
      params.doctorId = filters.doctorId;
    }

    if (filters.patientId) {
      sql += ' AND patient_id = @patientId';
      params.patientId = filters.patientId;
    }

    if (filters.severity) {
      sql += ' AND severity = @severity';
      params.severity = filters.severity;
    }

    if (filters.startDate) {
      sql += ' AND created_at >= @startDate';
      params.startDate = new Date(filters.startDate).toISOString();
    }

    if (filters.endDate) {
      sql += ' AND created_at <= @endDate';
      params.endDate = new Date(filters.endDate).toISOString();
    }

    sql += ' ORDER BY created_at DESC';

    if (filters.limit) {
      sql += ' LIMIT @limit';
      params.limit = filters.limit;
    }

    if (filters.offset) {
      sql += ' OFFSET @offset';
      params.offset = filters.offset;
    }

    const stmt = this.db.prepare(sql);
    const rows = stmt.all(params);
    return rows.map(row => this._rowToAlert(row));
  }

  /**
   * 根据ID获取告警
   * @param {string} alertId - 告警ID
   * @returns {Object|null} 告警对象或null
   */
  getAlertById(alertId) {
    const stmt = this.db.prepare('SELECT * FROM alerts WHERE id = ?');
    const row = stmt.get(alertId);
    return row ? this._rowToAlert(row) : null;
  }

  /**
   * 更新告警状态
   * @param {string} alertId - 告警ID
   * @param {string} status - 新状态
   * @returns {boolean} 是否成功
   */
  updateAlertStatus(alertId, status) {
    const stmt = this.db.prepare('UPDATE alerts SET status = ? WHERE id = ?');
    const result = stmt.run(status, alertId);
    return result.changes > 0;
  }

  /**
   * 确认告警
   * @param {string} alertId - 告警ID
   * @param {string} userId - 确认人ID
   * @returns {boolean} 是否成功
   */
  acknowledgeAlert(alertId, userId) {
    const stmt = this.db.prepare(`
      UPDATE alerts
      SET status = 'acknowledged', acknowledged_at = ?, acknowledged_by = ?
      WHERE id = ?
    `);
    const result = stmt.run(new Date().toISOString(), userId, alertId);
    return result.changes > 0;
  }

  /**
   * 获取待处理告警数量
   * @param {Object} filters - 筛选条件
   * @returns {number} 待处理告警数量
   */
  getPendingCount(filters = {}) {
    let sql = 'SELECT COUNT(*) as count FROM alerts WHERE status = ?';
    const params = ['pending'];

    if (filters.departmentId) {
      sql += ' AND department_id = ?';
      params.push(filters.departmentId);
    }

    if (filters.severity) {
      sql += ' AND severity = ?';
      params.push(filters.severity);
    }

    const stmt = this.db.prepare(sql);
    const result = stmt.get(...params);
    return result.count;
  }

  /**
   * 删除告警
   * @param {string} alertId - 告警ID
   * @returns {boolean} 是否成功
   */
  deleteAlert(alertId) {
    const stmt = this.db.prepare('DELETE FROM alerts WHERE id = ?');
    const result = stmt.run(alertId);
    return result.changes > 0;
  }

  /**
   * 批量创建告警
   * @param {Array} alerts - 告警数据数组
   * @returns {number} 成功创建的告警数量
   */
  batchCreateAlerts(alerts) {
    const insert = this.db.prepare(`
      INSERT INTO alerts (
        id, patient_id, patient_name, doctor_id, doctor_name,
        chapter_id, chapter_name, field_id, field_name,
        message, severity, status, created_at,
        department_id, department_name, visit_id
      ) VALUES (
        @id, @patient_id, @patient_name, @doctor_id, @doctor_name,
        @chapter_id, @chapter_name, @field_id, @field_name,
        @message, @severity, @status, @created_at,
        @department_id, @department_name, @visit_id
      )
    `);

    const insertMany = this.db.transaction((alerts) => {
      let count = 0;
      for (const alertData of alerts) {
        try {
          const alert = {
            id: alertData.id,
            patient_id: alertData.patientId || '',
            patient_name: alertData.patientName || '',
            doctor_id: alertData.doctorId || '',
            doctor_name: alertData.doctorName || '',
            chapter_id: alertData.chapterId || '',
            chapter_name: alertData.chapterName || '',
            field_id: alertData.fieldId || '',
            field_name: alertData.fieldName || '',
            message: alertData.message || '',
            severity: alertData.severity || 'warning',
            status: alertData.status || 'pending',
            created_at: alertData.createdAt ? new Date(alertData.createdAt).toISOString() : new Date().toISOString(),
            department_id: alertData.departmentId || '',
            department_name: alertData.departmentName || '',
            visit_id: alertData.visitId || ''
          };
          insert.run(alert);
          count++;
        } catch (err) {
          // 跳过已存在的告警（ID重复）
          if (!err.message.includes('UNIQUE constraint failed')) {
            throw err;
          }
        }
      }
      return count;
    });

    return insertMany(alerts);
  }

  /**
   * 关闭数据库连接
   */
  close() {
    if (this.db) {
      this.db.close();
      this.db = null;
    }
  }

  /**
   * 将数据库行转换为Alert对象
   * @param {Object} row - 数据库行
   * @returns {Object} Alert对象
   */
  _rowToAlert(row) {
    return {
      id: row.id,
      patientId: row.patient_id,
      patientName: row.patient_name,
      doctorId: row.doctor_id,
      doctorName: row.doctor_name,
      chapterId: row.chapter_id,
      chapterName: row.chapter_name,
      fieldId: row.field_id,
      fieldName: row.field_name,
      message: row.message,
      severity: row.severity,
      status: row.status,
      createdAt: row.created_at,
      acknowledgedAt: row.acknowledged_at,
      acknowledgedBy: row.acknowledged_by,
      escalatedAt: row.escalated_at,
      departmentId: row.department_id,
      departmentName: row.department_name,
      visitId: row.visit_id
    };
  }
}

module.exports = AlertStorage;