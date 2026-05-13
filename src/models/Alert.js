/**
 * 告警模型
 * 用于记录病历缺项告警信息
 */
class Alert {
  constructor(data = {}) {
    this.id = data.id || null;
    this.patientId = data.patientId || '';
    this.patientName = data.patientName || '';
    this.doctorId = data.doctorId || '';
    this.doctorName = data.doctorName || '';
    this.chapterId = data.chapterId || '';
    this.chapterName = data.chapterName || '';
    this.fieldId = data.fieldId || '';
    this.fieldName = data.fieldName || '';
    this.message = data.message || '';
    this.severity = data.severity || 'warning';
    this.status = data.status || 'pending'; // pending, acknowledged, resolved, escalated
    this.createdAt = data.createdAt || new Date();
    this.acknowledgedAt = data.acknowledgedAt || null;
    this.acknowledgedBy = data.acknowledgedBy || null;
    this.escalatedAt = data.escalatedAt || null;
    this.departmentId = data.departmentId || '';
    this.departmentName = data.departmentName || '';
    this.visitId = data.visitId || '';
  }

  /**
   * 确认告警
   * @param {string} userId - 确认人ID
   */
  acknowledge(userId) {
    this.status = 'acknowledged';
    this.acknowledgedAt = new Date();
    this.acknowledgedBy = userId;
  }

  /**
   * 升级告警
   */
  escalate() {
    this.status = 'escalated';
    this.escalatedAt = new Date();
  }

  /**
   * 解决告警
   */
  resolve() {
    this.status = 'resolved';
  }

  /**
   * 转为JSON对象
   */
  toJSON() {
    return {
      id: this.id,
      patientId: this.patientId,
      patientName: this.patientName,
      doctorId: this.doctorId,
      doctorName: this.doctorName,
      chapterId: this.chapterId,
      chapterName: this.chapterName,
      fieldId: this.fieldId,
      fieldName: this.fieldName,
      message: this.message,
      severity: this.severity,
      status: this.status,
      createdAt: this.createdAt,
      acknowledgedAt: this.acknowledgedAt,
      acknowledgedBy: this.acknowledgedBy,
      escalatedAt: this.escalatedAt,
      departmentId: this.departmentId,
      departmentName: this.departmentName,
      visitId: this.visitId
    };
  }
}

module.exports = Alert;