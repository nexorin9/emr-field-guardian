/**
 * 告警仓库
 * 封装告警的业务逻辑，调用AlertStorage进行数据持久化
 */
const AlertStorage = require('./AlertStorage');
const Alert = require('../models/Alert');

class AlertRepository {
  constructor(dbPath = null) {
    this.storage = new AlertStorage(dbPath);
    this.storage.init();
  }

  /**
   * 创建新告警
   * @param {Object} alertData - 告警数据
   * @returns {Alert} 创建的告警对象
   */
  createAlert(alertData) {
    // 生成唯一ID
    if (!alertData.id) {
      alertData.id = this._generateAlertId(alertData);
    }

    // 设置创建时间
    alertData.createdAt = alertData.createdAt || new Date();

    // 设置默认状态
    alertData.status = alertData.status || 'pending';

    // 设置默认严重程度
    alertData.severity = alertData.severity || this._getSeverityFromChapter(alertData.chapterId);

    return this.storage.createAlert(alertData);
  }

  /**
   * 根据ID获取告警
   * @param {string} alertId - 告警ID
   * @returns {Alert|null} 告警对象或null
   */
  getAlertById(alertId) {
    return this.storage.getAlertById(alertId);
  }

  /**
   * 查询告警列表
   * @param {Object} filters - 筛选条件
   * @returns {Array} 告警列表
   */
  getAlerts(filters = {}) {
    return this.storage.getAlerts(filters);
  }

  /**
   * 获取待处理告警
   * @param {Object} options - 选项（科室、严重程度等）
   * @returns {Array} 待处理告警列表
   */
  getPendingAlerts(options = {}) {
    const filters = { status: 'pending', ...options };
    return this.storage.getAlerts(filters);
  }

  /**
   * 获取已确认告警
   * @param {Object} options - 选项
   * @returns {Array} 已确认告警列表
   */
  getAcknowledgedAlerts(options = {}) {
    const filters = { status: 'acknowledged', ...options };
    return this.storage.getAlerts(filters);
  }

  /**
   * 获取已升级告警
   * @param {Object} options - 选项
   * @returns {Array} 已升级告警列表
   */
  getEscalatedAlerts(options = {}) {
    const filters = { status: 'escalated', ...options };
    return this.storage.getAlerts(filters);
  }

  /**
   * 更新告警状态
   * @param {string} alertId - 告警ID
   * @param {string} status - 新状态
   * @returns {boolean} 是否成功
   */
  updateAlertStatus(alertId, status) {
    const validStatuses = ['pending', 'acknowledged', 'resolved', 'escalated'];
    if (!validStatuses.includes(status)) {
      throw new Error(`无效的告警状态: ${status}`);
    }
    return this.storage.updateAlertStatus(alertId, status);
  }

  /**
   * 确认告警
   * @param {string} alertId - 告警ID
   * @param {string} userId - 确认人ID
   * @returns {boolean} 是否成功
   */
  acknowledgeAlert(alertId, userId) {
    const alert = this.storage.getAlertById(alertId);
    if (!alert) {
      return false;
    }
    return this.storage.acknowledgeAlert(alertId, userId);
  }

  /**
   * 解决告警
   * @param {string} alertId - 告警ID
   * @returns {boolean} 是否成功
   */
  resolveAlert(alertId) {
    return this.storage.updateAlertStatus(alertId, 'resolved');
  }

  /**
   * 升级告警
   * @param {string} alertId - 告警ID
   * @returns {boolean} 是否成功
   */
  escalateAlert(alertId) {
    const alert = this.storage.getAlertById(alertId);
    if (!alert) {
      return false;
    }

    // 更新状态
    this.storage.updateAlertStatus(alertId, 'escalated');

    // 更新升级时间（直接在数据库中更新）
    const stmt = this.storage.db.prepare('UPDATE alerts SET escalated_at = ? WHERE id = ?');
    stmt.run(new Date().toISOString(), alertId);

    return true;
  }

  /**
   * 获取待处理告警数量
   * @param {Object} options - 选项
   * @returns {number} 待处理告警数量
   */
  getPendingCount(options = {}) {
    return this.storage.getPendingCount(options);
  }

  /**
   * 批量创建告警
   * @param {Array} alertsData - 告警数据数组
   * @returns {number} 成功创建的告警数量
   */
  batchCreateAlerts(alertsData) {
    // 为每个告警生成唯一ID
    const alertsWithIds = alertsData.map((alertData, index) => ({
      ...alertData,
      id: alertData.id || this._generateAlertId(alertData, index),
      createdAt: alertData.createdAt || new Date(),
      status: alertData.status || 'pending',
      severity: alertData.severity || this._getSeverityFromChapter(alertData.chapterId)
    }));

    return this.storage.batchCreateAlerts(alertsWithIds);
  }

  /**
   * 删除告警
   * @param {string} alertId - 告警ID
   * @returns {boolean} 是否成功
   */
  deleteAlert(alertId) {
    return this.storage.deleteAlert(alertId);
  }

  /**
   * 按科室统计告警
   * @param {string} startDate - 开始日期
   * @param {string} endDate - 结束日期
   * @returns {Array} 按科室统计的告警列表
   */
  getAlertStatsByDepartment(startDate = null, endDate = null) {
    const filters = {};
    if (startDate) filters.startDate = startDate;
    if (endDate) filters.endDate = endDate;

    const alerts = this.storage.getAlerts(filters);
    const stats = {};

    alerts.forEach(alert => {
      const deptId = alert.departmentId || 'unknown';
      if (!stats[deptId]) {
        stats[deptId] = {
          departmentId: deptId,
          departmentName: alert.departmentName || '未知科室',
          total: 0,
          pending: 0,
          acknowledged: 0,
          escalated: 0,
          resolved: 0
        };
      }
      stats[deptId].total++;
      stats[deptId][alert.status]++;
    });

    return Object.values(stats);
  }

  /**
   * 按医生统计告警
   * @param {string} startDate - 开始日期
   * @param {string} endDate - 结束日期
   * @returns {Array} 按医生统计的告警列表
   */
  getAlertStatsByDoctor(startDate = null, endDate = null) {
    const filters = {};
    if (startDate) filters.startDate = startDate;
    if (endDate) filters.endDate = endDate;

    const alerts = this.storage.getAlerts(filters);
    const stats = {};

    alerts.forEach(alert => {
      const doctorId = alert.doctorId || 'unknown';
      if (!stats[doctorId]) {
        stats[doctorId] = {
          doctorId: doctorId,
          doctorName: alert.doctorName || '未知医生',
          total: 0,
          pending: 0,
          acknowledged: 0,
          escalated: 0,
          resolved: 0
        };
      }
      stats[doctorId].total++;
      stats[doctorId][alert.status]++;
    });

    return Object.values(stats);
  }

  /**
   * 按章节统计告警
   * @param {string} startDate - 开始日期
   * @param {string} endDate - 结束日期
   * @returns {Array} 按章节统计的告警列表
   */
  getAlertStatsByChapter(startDate = null, endDate = null) {
    const filters = {};
    if (startDate) filters.startDate = startDate;
    if (endDate) filters.endDate = endDate;

    const alerts = this.storage.getAlerts(filters);
    const stats = {};

    alerts.forEach(alert => {
      const chapterId = alert.chapterId || 'unknown';
      if (!stats[chapterId]) {
        stats[chapterId] = {
          chapterId: chapterId,
          chapterName: alert.chapterName || '未知章节',
          total: 0,
          pending: 0,
          acknowledged: 0,
          escalated: 0,
          resolved: 0
        };
      }
      stats[chapterId].total++;
      stats[chapterId][alert.status]++;
    });

    return Object.values(stats);
  }

  /**
   * 获取告警趋势（按天统计）
   * @param {string} startDate - 开始日期
   * @param {string} endDate - 结束日期
   * @returns {Array} 按天统计的告警趋势
   */
  getAlertTrend(startDate, endDate) {
    const filters = { startDate, endDate, limit: 1000 };
    const alerts = this.storage.getAlerts(filters);
    const trend = {};

    alerts.forEach(alert => {
      const date = alert.createdAt.split('T')[0];
      if (!trend[date]) {
        trend[date] = {
          date: date,
          total: 0,
          pending: 0,
          acknowledged: 0,
          escalated: 0,
          resolved: 0
        };
      }
      trend[date].total++;
      trend[date][alert.status]++;
    });

    return Object.values(trend).sort((a, b) => a.date.localeCompare(b.date));
  }

  /**
   * 关闭仓库（关闭数据库连接）
   */
  close() {
    this.storage.close();
  }

  /**
   * 生成唯一告警ID
   * @param {Object} alertData - 告警数据
   * @param {number} index - 索引（用于批量创建）
   * @returns {string} 唯一ID
   */
  _generateAlertId(alertData, index = 0) {
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(2, 8);
    const part = alertData.chapterId ? alertData.chapterId.substring(0, 3) : 'ALT';
    return `ALT-${part}-${timestamp}-${random}${index > 0 ? `-${index}` : ''}`;
  }

  /**
   * 根据章节ID获取默认严重程度
   * @param {string} chapterId - 章节ID
   * @returns {string} 严重程度
   */
  _getSeverityFromChapter(chapterId) {
    // 关键章节使用较高严重程度
    const criticalChapters = ['surgery', 'emergency', 'icu', 'anesthesia'];
    if (criticalChapters.some(c => chapterId && chapterId.toLowerCase().includes(c))) {
      return 'high';
    }
    return 'warning';
  }
}

module.exports = AlertRepository;