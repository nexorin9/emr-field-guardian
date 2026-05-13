/**
 * 规则引擎单元测试
 */
const { describe, it } = require('node:test');
const assert = require('node:assert');

const RuleEngine = require('../src/engine/RuleEngine');

describe('RuleEngine', () => {
  describe('constructor', () => {
    it('should initialize with empty rules', () => {
      const engine = new RuleEngine();
      assert.strictEqual(engine.rules.length, 0);
      assert.strictEqual(engine.getRuleCount(), 0);
    });
  });

  describe('validateRule()', () => {
    it('should return false for null rule', () => {
      const engine = new RuleEngine();
      assert.strictEqual(engine.validateRule(null), false);
    });

    it('should return false for rule without id', () => {
      const engine = new RuleEngine();
      assert.strictEqual(engine.validateRule({ chapterId: 'test', fieldId: 'field' }), false);
    });

    it('should return false for rule without chapterId', () => {
      const engine = new RuleEngine();
      assert.strictEqual(engine.validateRule({ id: 'rule1', fieldId: 'field' }), false);
    });

    it('should return false for rule without fieldId', () => {
      const engine = new RuleEngine();
      assert.strictEqual(engine.validateRule({ id: 'rule1', chapterId: 'chapter' }), false);
    });

    it('should return false for rule with invalid severity', () => {
      const engine = new RuleEngine();
      assert.strictEqual(engine.validateRule({ id: 'rule1', chapterId: 'chapter', fieldId: 'field', severity: 'invalid' }), false);
    });

    it('should return true for valid rule', () => {
      const engine = new RuleEngine();
      const rule = { id: 'rule1', chapterId: 'present_illness', fieldId: 'illnessDescription' };
      assert.strictEqual(engine.validateRule(rule), true);
    });

    it('should return true for valid rule with valid severity', () => {
      const engine = new RuleEngine();
      const rule = { id: 'rule1', chapterId: 'present_illness', fieldId: 'illnessDescription', severity: 'high' };
      assert.strictEqual(engine.validateRule(rule), true);
    });
  });

  describe('addRule()', () => {
    it('should add valid rule to rules array', () => {
      const engine = new RuleEngine();
      const rule = { id: 'rule1', chapterId: 'present_illness', fieldId: 'illnessDescription' };
      const result = engine.addRule(rule);
      assert.strictEqual(result, true);
      assert.strictEqual(engine.rules.length, 1);
    });

    it('should return false for invalid rule', () => {
      const engine = new RuleEngine();
      const result = engine.addRule({ id: 'rule1' }); // missing chapterId and fieldId
      assert.strictEqual(result, false);
    });

    it('should add rule to chapter map', () => {
      const engine = new RuleEngine();
      const rule = { id: 'rule1', chapterId: 'present_illness', fieldId: 'illnessDescription' };
      engine.addRule(rule);
      const chapterRules = engine.getRulesForChapter('present_illness');
      assert.strictEqual(chapterRules.length, 1);
    });
  });

  describe('removeRule()', () => {
    it('should remove existing rule', () => {
      const engine = new RuleEngine();
      engine.addRule({ id: 'rule1', chapterId: 'present_illness', fieldId: 'field1' });
      const result = engine.removeRule('rule1');
      assert.strictEqual(result, true);
      assert.strictEqual(engine.rules.length, 0);
    });

    it('should return false for non-existent rule', () => {
      const engine = new RuleEngine();
      const result = engine.removeRule('non_existent');
      assert.strictEqual(result, false);
    });
  });

  describe('getRulesForChapter()', () => {
    it('should return empty array for chapter with no rules', () => {
      const engine = new RuleEngine();
      const rules = engine.getRulesForChapter('non_existent');
      assert.strictEqual(rules.length, 0);
    });

    it('should return rules for chapter with rules', () => {
      const engine = new RuleEngine();
      engine.addRule({ id: 'rule1', chapterId: 'present_illness', fieldId: 'field1' });
      engine.addRule({ id: 'rule2', chapterId: 'present_illness', fieldId: 'field2' });
      const rules = engine.getRulesForChapter('present_illness');
      assert.strictEqual(rules.length, 2);
    });
  });

  describe('getRuleById()', () => {
    it('should return rule when exists', () => {
      const engine = new RuleEngine();
      engine.addRule({ id: 'rule1', chapterId: 'present_illness', fieldId: 'field1' });
      const rule = engine.getRuleById('rule1');
      assert.notStrictEqual(rule, null);
      assert.strictEqual(rule.id, 'rule1');
    });

    it('should return null for non-existent rule', () => {
      const engine = new RuleEngine();
      const rule = engine.getRuleById('non_existent');
      assert.strictEqual(rule, null);
    });
  });

  describe('getAllRules()', () => {
    it('should return copy of rules array', () => {
      const engine = new RuleEngine();
      engine.addRule({ id: 'rule1', chapterId: 'present_illness', fieldId: 'field1' });
      const rules = engine.getAllRules();
      assert.strictEqual(rules.length, 1);
      rules.push({ id: 'rule2' }); // modifying returned array should not affect engine
      assert.strictEqual(engine.rules.length, 1);
    });
  });

  describe('clearRules()', () => {
    it('should clear all rules', () => {
      const engine = new RuleEngine();
      engine.addRule({ id: 'rule1', chapterId: 'present_illness', fieldId: 'field1' });
      engine.addRule({ id: 'rule2', chapterId: 'past_history', fieldId: 'field2' });
      engine.clearRules();
      assert.strictEqual(engine.rules.length, 0);
      assert.strictEqual(engine.getRuleCount(), 0);
    });
  });

  describe('loadRulesFromJSON()', () => {
    it('should return false for non-existent file', async () => {
      const engine = new RuleEngine();
      const result = await engine.loadRulesFromJSON('./non_existent.json');
      assert.strictEqual(result, false);
    });
  });

  describe('loadRulesFromYAML()', () => {
    it('should return false for non-existent file', async () => {
      const engine = new RuleEngine();
      const result = await engine.loadRulesFromYAML('./non_existent.yaml');
      assert.strictEqual(result, false);
    });
  });
});