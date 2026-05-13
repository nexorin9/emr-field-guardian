/**
 * 章节模型
 * 用于定义病历各章节及其字段配置
 */
class Chapter {
  constructor(data = {}) {
    this.id = data.id || '';
    this.name = data.name || '';
    this.fields = data.fields || [];
    this.requiredFields = data.requiredFields || [];
  }

  /**
   * 添加必填字段
   * @param {string} fieldId - 字段ID
   * @param {string} fieldName - 字段名称
   */
  addRequiredField(fieldId, fieldName) {
    if (!this.requiredFields.find(f => f.id === fieldId)) {
      this.requiredFields.push({ id: fieldId, name: fieldName });
    }
  }

  /**
   * 检查字段是否为必填
   * @param {string} fieldId - 字段ID
   * @returns {boolean}
   */
  isFieldRequired(fieldId) {
    return this.requiredFields.some(f => f.id === fieldId);
  }

  /**
   * 转换为JSON对象
   */
  toJSON() {
    return {
      id: this.id,
      name: this.name,
      fields: this.fields,
      requiredFields: this.requiredFields
    };
  }
}

module.exports = Chapter;