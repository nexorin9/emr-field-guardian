/**
 * 规则模型
 * 用于定义病历字段的检测规则
 */
class Rule {
  constructor(data = {}) {
    this.id = data.id || '';
    this.chapterId = data.chapterId || '';
    this.fieldId = data.fieldId || '';
    this.condition = data.condition || 'required'; // required, minLength, maxLength, pattern, etc.
    this.severity = data.severity || 'warning'; // info, warning, error, critical
    this.message = data.message || '';
    this.enabled = data.enabled !== undefined ? data.enabled : true;
    this.params = data.params || {};
  }

  /**
   * 校验规则是否有效
   * @returns {Object} { valid: boolean, errors: string[] }
   */
  validate() {
    const errors = [];
    if (!this.id) errors.push('规则ID不能为空');
    if (!this.chapterId) errors.push('章节ID不能为空');
    if (!this.fieldId) errors.push('字段ID不能为空');
    if (!this.condition) errors.push('条件不能为空');
    if (!this.message) errors.push('提示信息不能为空');

    const validConditions = ['required', 'minLength', 'maxLength', 'pattern', 'custom'];
    if (!validConditions.includes(this.condition)) {
      errors.push(`条件类型无效，支持：${validConditions.join(', ')}`);
    }

    const validSeverities = ['info', 'warning', 'error', 'critical'];
    if (!validSeverities.includes(this.severity)) {
      errors.push(`严重程度无效，支持：${validSeverities.join(', ')}`);
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }

  /**
   * 将规则转换为JSON对象
   */
  toJSON() {
    return {
      id: this.id,
      chapterId: this.chapterId,
      fieldId: this.fieldId,
      condition: this.condition,
      severity: this.severity,
      message: this.message,
      enabled: this.enabled,
      params: this.params
    };
  }
}

module.exports = Rule;