/**
 * 病历记录模型
 * 用于存储和分析病历记录
 */
class PatientRecord {
  constructor(data = {}) {
    this.id = data.id || '';
    this.patientId = data.patientId || '';
    this.patientName = data.patientName || '';
    this.visitId = data.visitId || '';
    this.visitType = data.visitType || 'inpatient'; // inpatient, outpatient, emergency
    this.departmentId = data.departmentId || '';
    this.departmentName = data.departmentName || '';
    this.doctorId = data.doctorId || '';
    this.doctorName = data.doctorName || '';
    this.chapters = data.chapters || {}; // { chapterId: { content: '', fields: {} } }
    this.createdAt = data.createdAt || new Date();
    this.updatedAt = data.updatedAt || new Date();
    this.completenessScore = data.completenessScore || null;
  }

  /**
   * 添加或更新章节内容
   * @param {string} chapterId - 章节ID
   * @param {string} content - 章节文本内容
   * @param {Object} fields - 章节字段
   */
  setChapter(chapterId, content, fields = {}) {
    this.chapters[chapterId] = {
      content: content,
      fields: fields,
      updatedAt: new Date()
    };
    this.updatedAt = new Date();
  }

  /**
   * 获取章节内容
   * @param {string} chapterId - 章节ID
   * @returns {Object|null}
   */
  getChapter(chapterId) {
    return this.chapters[chapterId] || null;
  }

  /**
   * 检查章节是否存在
   * @param {string} chapterId - 章节ID
   * @returns {boolean}
   */
  hasChapter(chapterId) {
    return !!this.chapters[chapterId];
  }

  /**
   * 计算完整度得分
   * @param {number} totalRequiredFields - 必填字段总数
   * @param {number} filledFields - 已填写字段数
   * @returns {number} 得分 0-100
   */
  calculateCompletenessScore(totalRequiredFields, filledFields) {
    if (totalRequiredFields === 0) return 100;
    return Math.round((filledFields / totalRequiredFields) * 100);
  }

  /**
   * 转换为JSON对象
   */
  toJSON() {
    return {
      id: this.id,
      patientId: this.patientId,
      patientName: this.patientName,
      visitId: this.visitId,
      visitType: this.visitType,
      departmentId: this.departmentId,
      departmentName: this.departmentName,
      doctorId: this.doctorId,
      doctorName: this.doctorName,
      chapters: this.chapters,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
      completenessScore: this.completenessScore
    };
  }
}

module.exports = PatientRecord;