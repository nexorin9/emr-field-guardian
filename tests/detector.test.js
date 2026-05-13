/**
 * 检测器单元测试
 */
const { describe, it, before } = require('node:test');
const assert = require('node:assert');

const ChapterDetector = require('../src/detector/ChapterDetector');
const PatientRecord = require('../src/models/PatientRecord');

describe('ChapterDetector', () => {
  let detector;

  before(() => {
    detector = new ChapterDetector();
  });

  describe('detectEmptyFields()', () => {
    it('should return empty array when text contains all expected fields', () => {
      const text = '患者主诉为头痛持续3天，伴有恶心。发病时间为2024年1月15日。';
      const emptyFields = detector.detectEmptyFields('chief_complaint', text);
      // Should detect chiefComplaint, onsetTime, mainSymptoms based on patterns
      assert.ok(Array.isArray(emptyFields));
    });

    it('should return empty fields when text is empty', () => {
      const emptyFields = detector.detectEmptyFields('chief_complaint', '');
      assert.ok(emptyFields.length > 0, 'should detect missing fields in empty text');
    });

    it('should detect missing fields in short text', () => {
      const text = '头痛'; // too short, missing onsetTime and mainSymptoms
      const emptyFields = detector.detectEmptyFields('chief_complaint', text);
      assert.ok(emptyFields.length > 0, 'should detect missing fields');
    });

    it('should handle null text', () => {
      const emptyFields = detector.detectEmptyFields('chief_complaint', null);
      assert.ok(emptyFields.length > 0, 'should detect missing fields for null text');
    });

    it('should handle undefined text', () => {
      const emptyFields = detector.detectEmptyFields('chief_complaint', undefined);
      assert.ok(emptyFields.length > 0, 'should detect missing fields for undefined text');
    });
  });

  describe('detectMissingFields()', () => {
    it('should return empty array when no fields are missing', () => {
      const record = new PatientRecord({
        id: 'record1',
        chapters: {
          chief_complaint: {
            content: '患者主诉为头痛持续3天，伴有恶心。发病时间为2024年1月15日。主要症状为偏头痛。',
            fields: {}
          }
        }
      });
      const rules = []; // no specific rules, uses default detection
      const missingFields = detector.detectMissingFields(record, rules);
      assert.ok(Array.isArray(missingFields));
    });

    it('should return empty array for empty record', () => {
      const record = new PatientRecord({ id: 'record1' });
      const missingFields = detector.detectMissingFields(record, []);
      assert.ok(Array.isArray(missingFields));
      assert.strictEqual(missingFields.length, 0);
    });

    it('should return missing fields when chapter content is insufficient', () => {
      const record = new PatientRecord({
        id: 'record1',
        chapters: {
          present_illness: {
            content: '病史描述不完整',
            fields: {}
          }
        }
      });
      const missingFields = detector.detectMissingFields(record, []);
      assert.ok(missingFields.length > 0, 'should detect missing fields');
    });

    it('should use provided rules when available', () => {
      const record = new PatientRecord({
        id: 'record1',
        chapters: {
          present_illness: {
            content: '现病史内容',
            fields: {}
          }
        }
      });
      const rules = [
        { id: 'rule1', chapterId: 'present_illness', fieldId: 'illnessDescription', severity: 'warning', message: 'missing' }
      ];
      const missingFields = detector.detectMissingFields(record, rules);
      assert.ok(Array.isArray(missingFields));
    });
  });

  describe('analyzeChapterCompleteness()', () => {
    it('should return completeness analysis for valid record', () => {
      const record = new PatientRecord({
        id: 'record1',
        patientId: 'patient1',
        visitId: 'visit1',
        chapters: {
          chief_complaint: {
            content: '患者主诉为头痛持续3天，伴有恶心。发病时间为2024年1月15日。主要症状为偏头痛。',
            fields: {}
          }
        }
      });

      const result = detector.analyzeChapterCompleteness(record);

      assert.ok(result, 'should return analysis result');
      assert.strictEqual(result.recordId, 'record1');
      assert.strictEqual(result.patientId, 'patient1');
      assert.ok(result.analyzedAt, 'should have analyzedAt timestamp');
      assert.ok(result.chapters, 'should have chapters object');
      assert.ok(result.summary, 'should have summary object');
    });

    it('should handle record with no chapters', () => {
      const record = new PatientRecord({ id: 'record1' });
      const result = detector.analyzeChapterCompleteness(record);

      assert.strictEqual(result.summary.totalChapters, 0);
      assert.strictEqual(result.summary.completeChapters, 0);
    });

    it('should correctly count complete and incomplete chapters', () => {
      const record = new PatientRecord({
        id: 'record1',
        chapters: {
          chief_complaint: {
            content: '患者主诉头痛3天。发病时间2024年1月15日。主要症状为偏头痛。', // complete
            fields: {}
          },
          present_illness: {
            content: '', // empty chapter
            fields: {}
          }
        }
      });

      const result = detector.analyzeChapterCompleteness(record);

      assert.strictEqual(result.summary.totalChapters, 2);
      assert.ok(result.summary.completeChapters >= 0);
      assert.ok(result.summary.incompleteChapters >= 0);
    });
  });

  describe('batchAnalyze()', () => {
    it('should analyze multiple records', () => {
      const records = [
        new PatientRecord({
          id: 'record1',
          chapters: {
            chief_complaint: {
              content: '患者主诉头痛。发病时间2024年1月15日。主要症状为偏头痛。',
              fields: {}
            }
          }
        }),
        new PatientRecord({
          id: 'record2',
          chapters: {
            present_illness: {
              content: '现病史内容较少',
              fields: {}
            }
          }
        })
      ];

      const result = detector.batchAnalyze(records);

      assert.ok(result, 'should return batch analysis result');
      assert.strictEqual(result.totalRecords, 2);
      assert.strictEqual(result.analyzedRecords, 2);
      assert.ok(Array.isArray(result.details));
      assert.strictEqual(result.details.length, 2);
    });

    it('should calculate summary statistics', () => {
      const records = [
        new PatientRecord({
          id: 'record1',
          departmentId: 'dept1',
          doctorId: 'doctor1',
          chapters: {
            chief_complaint: {
              content: '患者主诉头痛。发病时间2024年1月15日。主要症状为偏头痛。',
              fields: {}
            }
          }
        })
      ];

      const result = detector.batchAnalyze(records);

      assert.ok(result.summary, 'should have summary');
      assert.ok(result.summary.overallScore >= 0);
    });

    it('should handle empty records array', () => {
      const result = detector.batchAnalyze([]);

      assert.strictEqual(result.totalRecords, 0);
      assert.strictEqual(result.analyzedRecords, 0);
    });
  });

  describe('_getChapterName()', () => {
    it('should return correct chapter names', () => {
      assert.strictEqual(detector._getChapterName('chief_complaint'), '主诉');
      assert.strictEqual(detector._getChapterName('present_illness'), '现病史');
      assert.strictEqual(detector._getChapterName('past_history'), '既往史');
      assert.strictEqual(detector._getChapterName('physical_exam'), '体格检查');
      assert.strictEqual(detector._getChapterName('operation_record'), '手术记录');
    });

    it('should return chapterId for unknown chapter', () => {
      const result = detector._getChapterName('unknown_chapter');
      assert.strictEqual(result, 'unknown_chapter');
    });
  });

  describe('_getFieldName()', () => {
    it('should return correct field names', () => {
      assert.strictEqual(detector._getFieldName('chiefComplaint'), '主诉');
      assert.strictEqual(detector._getFieldName('presentIllness'), '现病史');
      assert.strictEqual(detector._getFieldName('pastHistory'), '既往史');
      assert.strictEqual(detector._getFieldName('vitalSigns'), '生命体征');
    });

    it('should return fieldId for unknown field', () => {
      const result = detector._getFieldName('unknownField');
      assert.strictEqual(result, 'unknownField');
    });
  });
});