/**
 * 规则引擎核心类
 * 负责规则的加载、校验、存储和查询
 */

const fs = require('fs');
const path = require('path');
const yaml = require('js-yaml');

class RuleEngine {
  constructor() {
    this.rules = [];
    this.ruleMap = new Map(); // chapterId -> rules[]
  }

  /**
   * 从YAML文件加载规则
   * @param {string} filePath - YAML文件路径
   * @returns {Promise<boolean>} 加载是否成功
   */
  async loadRulesFromYAML(filePath) {
    try {
      const absolutePath = path.resolve(filePath);
      const content = fs.readFileSync(absolutePath, 'utf8');
      const data = yaml.load(content);

      if (data.rules && Array.isArray(data.rules)) {
        for (const rule of data.rules) {
          if (this.validateRule(rule)) {
            this.rules.push(rule);
            this._addToMap(rule);
          }
        }
        return true;
      }
      return false;
    } catch (error) {
      console.error(`加载YAML规则失败: ${error.message}`);
      return false;
    }
  }

  /**
   * 从JSON文件加载规则
   * @param {string} filePath - JSON文件路径
   * @returns {Promise<boolean>} 加载是否成功
   */
  async loadRulesFromJSON(filePath) {
    try {
      const absolutePath = path.resolve(filePath);
      const content = fs.readFileSync(absolutePath, 'utf8');
      const data = JSON.parse(content);

      if (data.rules && Array.isArray(data.rules)) {
        for (const rule of data.rules) {
          if (this.validateRule(rule)) {
            this.rules.push(rule);
            this._addToMap(rule);
          }
        }
        return true;
      }
      return false;
    } catch (error) {
      console.error(`加载JSON规则失败: ${error.message}`);
      return false;
    }
  }

  /**
   * 校验规则格式
   * @param {Object} rule - 规则对象
   * @returns {boolean} 规则是否有效
   */
  validateRule(rule) {
    if (!rule) return false;
    if (!rule.id || typeof rule.id !== 'string') return false;
    if (!rule.chapterId || typeof rule.chapterId !== 'string') return false;
    if (!rule.fieldId || typeof rule.fieldId !== 'string') return false;
    if (rule.severity && !['low', 'medium', 'high', 'critical'].includes(rule.severity)) {
      return false;
    }
    return true;
  }

  /**
   * 添加规则到内部映射
   * @param {Object} rule - 规则对象
   * @private
   */
  _addToMap(rule) {
    if (!this.ruleMap.has(rule.chapterId)) {
      this.ruleMap.set(rule.chapterId, []);
    }
    this.ruleMap.get(rule.chapterId).push(rule);
  }

  /**
   * 获取指定章节的规则
   * @param {string} chapterId - 章节ID
   * @returns {Array} 规则数组
   */
  getRulesForChapter(chapterId) {
    return this.ruleMap.get(chapterId) || [];
  }

  /**
   * 获取所有规则
   * @returns {Array} 所有规则数组
   */
  getAllRules() {
    return [...this.rules];
  }

  /**
   * 根据ID获取规则
   * @param {string} ruleId - 规则ID
   * @returns {Object|null} 规则对象
   */
  getRuleById(ruleId) {
    return this.rules.find(r => r.id === ruleId) || null;
  }

  /**
   * 添加单条规则
   * @param {Object} rule - 规则对象
   * @returns {boolean} 添加是否成功
   */
  addRule(rule) {
    if (!this.validateRule(rule)) {
      return false;
    }
    this.rules.push(rule);
    this._addToMap(rule);
    return true;
  }

  /**
   * 删除规则
   * @param {string} ruleId - 规则ID
   * @returns {boolean} 删除是否成功
   */
  removeRule(ruleId) {
    const index = this.rules.findIndex(r => r.id === ruleId);
    if (index === -1) return false;

    const rule = this.rules[index];
    this.rules.splice(index, 1);

    // 从map中移除
    const chapterRules = this.ruleMap.get(rule.chapterId);
    if (chapterRules) {
      const mapIndex = chapterRules.findIndex(r => r.id === ruleId);
      if (mapIndex !== -1) {
        chapterRules.splice(mapIndex, 1);
      }
    }
    return true;
  }

  /**
   * 清空所有规则
   */
  clearRules() {
    this.rules = [];
    this.ruleMap.clear();
  }

  /**
   * 获取规则数量
   * @returns {number} 规则总数
   */
  getRuleCount() {
    return this.rules.length;
  }
}

module.exports = RuleEngine;