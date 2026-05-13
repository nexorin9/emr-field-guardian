/**
 * 章节完整性检测器
 * 分析病历文本，检测必填字段是否已填写
 */

const PatientRecord = require('../models/PatientRecord');
const Chapter = require('../models/Chapter');
const Rule = require('../models/Rule');

class ChapterDetector {
  constructor() {
    this.detectionPatterns = this._initDetectionPatterns();
  }

  /**
   * 初始化检测模式
   * @private
   */
  _initDetectionPatterns() {
    return {
      // 常见章节标识符模式
      chapterHeaders: [
        /^(现病史|既往史|体格检查|辅助检查|初步诊断|诊疗计划|手术记录|病程记录|出院记录)/,
        /^[一二三四五六七八九十]+[、.．][现往体辅初诊诊疗手术病出]/,
        /^(PROBLEM|LIST|SUBJECTIVE|OBJECTIVE|ASSESSMENT|PLAN)/i
      ],
      // 字段标识符模式
      fieldPatterns: {
        // 通用字段
        chiefComplaint: /主诉|主要症状|就诊原因/,
        presentIllness: /现病史|发病情况|病情描述/,
        pastHistory: /既往史|过去史|既往病史|曾患疾病/,
        personalHistory: /个人史|生活习惯|嗜好/,
        familyHistory: /家族史|家属史|遗传病史/,
        allergyHistory: /过敏史|药物过敏|过敏情况|食物过敏/,
        physicalExam: /体格检查|查体|一般情况/,
        vitalSigns: /生命体征|体温|脉搏|呼吸|血压/,
        generalStatus: /神志|精神状态|面色|表情|发育|营养/,
        skin: /皮肤|黏膜|淋巴结/,
        head: /头颅|眼|耳|鼻|口|喉|颈部/,
        chest: /胸廓|肺部|心脏|血管/,
        abdomen: /腹部|肝|脾|胃肠/,
        spine: /脊柱|四肢|关节|肌肉/,
        nervous: /神经|生理反射|病理反射|脑膜刺激征/,
        labResults: /实验室检查|化验|检验结果|辅助检查/,
        imagingResults: /影像学检查|X线|CT|MRI|B超|超声/,
        diagnosis: /诊断|初步诊断|确定诊断|出院诊断/,
        treatment: /治疗|诊疗计划|处理|治疗方案/,
        prognosis: /预后|注意事项|健康教育/
      }
    };
  }

  /**
   * 检测文本中的空字段
   * @param {string} chapterId - 章节ID
   * @param {string} text - 章节文本内容
   * @returns {Array} 空字段列表 [{ fieldId, fieldName, matched: false }]
   */
  detectEmptyFields(chapterId, text) {
    const emptyFields = [];
    const normalizedText = text ? text.trim() : '';

    // 定义章节对应的应检字段
    const chapterFields = this._getFieldsForChapter(chapterId);

    for (const field of chapterFields) {
      const fieldId = field.id;
      const pattern = this.detectionPatterns.fieldPatterns[fieldId];

      if (pattern) {
        // 使用正则匹配字段是否在文本中出现
        const matched = pattern.test(normalizedText);
        if (!matched) {
          emptyFields.push({
            fieldId: fieldId,
            fieldName: field.name,
            matched: false,
            chapterId: chapterId
          });
        }
      } else {
        // 对于没有特定模式的字段，检查文本是否为空或只有标点
        const hasContent = normalizedText.length > 10 && /[^\s\d.,，。;；：:]/.test(normalizedText);
        if (!hasContent) {
          emptyFields.push({
            fieldId: fieldId,
            fieldName: field.name,
            matched: false,
            chapterId: chapterId,
            reason: 'insufficient_content'
          });
        }
      }
    }

    return emptyFields;
  }

  /**
   * 获取章节对应的字段列表
   * @param {string} chapterId - 章节ID
   * @returns {Array} 字段列表
   */
  _getFieldsForChapter(chapterId) {
    // 默认病历章节字段配置
    const defaultChapterFields = {
      'chief_complaint': [
        { id: 'chiefComplaint', name: '主诉' },
        { id: 'onsetTime', name: '发病时间' },
        { id: 'mainSymptoms', name: '主要症状' }
      ],
      'present_illness': [
        { id: 'illnessDescription', name: '现病史描述' },
        { id: 'symptoms', name: '症状' },
        { id: 'conditionChange', name: '病情变化' },
        { id: 'treatmentHistory', name: '治疗经过' }
      ],
      'past_history': [
        { id: 'pastIllness', name: '既往史' },
        { id: 'surgeryHistory', name: '手术史' },
        { id: 'traumaHistory', name: '外伤史' },
        { id: 'transfusionHistory', name: '输血史' }
      ],
      'allergy_history': [
        { id: 'drugAllergy', name: '药物过敏' },
        { id: 'foodAllergy', name: '食物过敏' },
        { id: 'otherAllergy', name: '其他过敏' }
      ],
      'physical_exam': [
        { id: 'generalStatus', name: '一般状况' },
        { id: 'vitalSigns', name: '生命体征' },
        { id: 'skinMucosa', name: '皮肤黏膜' },
        { id: 'headNeck', name: '头颈部' },
        { id: 'chestAbdomen', name: '胸腹部' },
        { id: 'limbsSpine', name: '四肢脊柱' },
        { id: 'nervousSystem', name: '神经系统' }
      ],
      'auxiliary_exam': [
        { id: 'labResults', name: '实验室检查' },
        { id: 'imagingResults', name: '影像学检查' },
        { id: 'otherExam', name: '其他检查' }
      ],
      'diagnosis': [
        { id: 'primaryDiagnosis', name: '主要诊断' },
        { id: 'secondaryDiagnosis', name: '次要诊断' },
        { id: 'complication', name: '并发症' }
      ],
      'treatment_plan': [
        { id: 'medication', name: '药物治疗' },
        { id: 'procedure', name: '操作处理' },
        { id: 'nursing', name: '护理计划' }
      ],
      'operation_record': [
        { id: 'operationName', name: '手术名称' },
        { id: 'operationDate', name: '手术日期' },
        { id: 'surgeon', name: '手术者' },
        { id: 'anesthesia', name: '麻醉方式' },
        { id: 'findings', name: '术中所见' },
        { id: 'procedure', name: '手术经过' }
      ],
      'discharge_record': [
        { id: 'hospitalCourse', name: '住院经过' },
        { id: 'dischargeDiagnosis', name: '出院诊断' },
        { id: 'dischargeCondition', name: '出院情况' },
        { id: 'dischargeOrders', name: '出院医嘱' }
      ]
    };

    return defaultChapterFields[chapterId] || [
      { id: 'general', name: '通用字段' }
    ];
  }

  /**
   * 检测病历记录中的缺失字段
   * @param {PatientRecord} record - 病历记录
   * @param {Array} rules - 规则数组（来自RuleEngine）
   * @returns {Array} 缺失字段列表
   */
  detectMissingFields(record, rules) {
    const missingFields = [];

    if (!record || !record.chapters) {
      return missingFields;
    }

    // 按章节分组处理
    const chapterIds = Object.keys(record.chapters);

    for (const chapterId of chapterIds) {
      const chapterData = record.chapters[chapterId];
      const chapterText = chapterData.content || '';
      const chapterRules = rules.filter(r => r.chapterId === chapterId);

      if (chapterRules.length > 0) {
        // 使用规则检测
        for (const rule of chapterRules) {
          const fieldId = rule.fieldId;
          const fieldName = this._getFieldName(fieldId);
          const isFilled = this._checkFieldFilled(fieldId, chapterText, chapterData.fields);

          if (!isFilled) {
            missingFields.push({
              fieldId: fieldId,
              fieldName: fieldName,
              chapterId: chapterId,
              severity: rule.severity || 'warning',
              message: rule.message || `字段 [${fieldName}] 未填写`,
              ruleId: rule.id
            });
          }
        }
      } else {
        // 无特定规则时，使用默认检测
        const emptyFields = this.detectEmptyFields(chapterId, chapterText);
        for (const field of emptyFields) {
          missingFields.push({
            fieldId: field.fieldId,
            fieldName: field.fieldName,
            chapterId: chapterId,
            severity: 'warning',
            message: `字段 [${field.fieldName}] 未填写`
          });
        }
      }
    }

    return missingFields;
  }

  /**
   * 检查字段是否已填写
   * @param {string} fieldId - 字段ID
   * @param {string} text - 章节文本
   * @param {Object} fields - 字段对象
   * @returns {boolean}
   * @private
   */
  _checkFieldFilled(fieldId, text, fields) {
    // 如果有结构化字段数据，优先检查
    if (fields && fields[fieldId] !== undefined) {
      const value = fields[fieldId];
      if (typeof value === 'string') {
        return value.trim().length > 0;
      }
      return !!value;
    }

    // 否则检查文本中是否包含字段相关内容
    const pattern = this.detectionPatterns.fieldPatterns[fieldId];
    if (pattern) {
      return pattern.test(text);
    }

    // 默认检查文本是否有足够内容
    return text && text.trim().length > 20;
  }

  /**
   * 获取字段名称
   * @param {string} fieldId - 字段ID
   * @returns {string} 字段名称
   * @private
   */
  _getFieldName(fieldId) {
    const fieldNames = {
      chiefComplaint: '主诉',
      presentIllness: '现病史',
      pastHistory: '既往史',
      personalHistory: '个人史',
      familyHistory: '家族史',
      allergyHistory: '过敏史',
      physicalExam: '体格检查',
      vitalSigns: '生命体征',
      generalStatus: '一般状况',
      skin: '皮肤黏膜',
      head: '头颈部',
      chest: '胸腹部',
      abdomen: '腹部',
      spine: '脊柱四肢',
      nervous: '神经系统',
      labResults: '实验室检查',
      imagingResults: '影像学检查',
      diagnosis: '诊断',
      treatment: '诊疗计划',
      operationName: '手术名称',
      operationDate: '手术日期',
      surgeon: '手术者',
      anesthesia: '麻醉方式',
      findings: '术中所见',
      procedure: '手术经过',
      dischargeDiagnosis: '出院诊断',
      dischargeCondition: '出院情况',
      dischargeOrders: '出院医嘱'
    };

    return fieldNames[fieldId] || fieldId;
  }

  /**
   * 分析单份病历各章节完整性
   * @param {PatientRecord} patientRecord - 病历记录
   * @returns {Object} 完整性分析结果
   */
  analyzeChapterCompleteness(patientRecord) {
    const result = {
      recordId: patientRecord.id,
      patientId: patientRecord.patientId,
      visitId: patientRecord.visitId,
      analyzedAt: new Date().toISOString(),
      chapters: {},
      summary: {
        totalChapters: 0,
        completeChapters: 0,
        incompleteChapters: 0,
        overallScore: 0,
        missingFieldsCount: 0
      }
    };

    const chapters = patientRecord.chapters || {};
    const chapterIds = Object.keys(chapters);

    // 统计所有章节
    result.summary.totalChapters = chapterIds.length;

    for (const chapterId of chapterIds) {
      const chapterData = chapters[chapterId];
      const text = chapterData.content || '';
      const emptyFields = this.detectEmptyFields(chapterId, text);

      const chapterResult = {
        chapterId: chapterId,
        chapterName: this._getChapterName(chapterId),
        hasContent: text.length > 0,
        contentLength: text.length,
        emptyFieldsCount: emptyFields.length,
        emptyFields: emptyFields,
        isComplete: emptyFields.length === 0,
        fieldsAnalyzed: this._getFieldsForChapter(chapterId).length
      };

      result.chapters[chapterId] = chapterResult;

      if (emptyFields.length === 0 && text.length > 0) {
        result.summary.completeChapters++;
      } else if (emptyFields.length > 0) {
        result.summary.incompleteChapters++;
        result.summary.missingFieldsCount += emptyFields.length;
      }
    }

    // 计算总体得分
    if (result.summary.totalChapters > 0) {
      const completenessRatio = result.summary.completeChapters / result.summary.totalChapters;
      result.summary.overallScore = Math.round(completenessRatio * 100);
    }

    return result;
  }

  /**
   * 获取章节名称
   * @param {string} chapterId - 章节ID
   * @returns {string}
   * @private
   */
  _getChapterName(chapterId) {
    const chapterNames = {
      'chief_complaint': '主诉',
      'present_illness': '现病史',
      'past_history': '既往史',
      'allergy_history': '过敏史',
      'personal_history': '个人史',
      'family_history': '家族史',
      'physical_exam': '体格检查',
      'auxiliary_exam': '辅助检查',
      'preliminary_diagnosis': '初步诊断',
      'diagnosis': '诊断',
      'treatment_plan': '诊疗计划',
      'operation_record': '手术记录',
      'discharge_record': '出院记录',
      'nursing_record': '护理记录',
      'progress_note': '病程记录'
    };

    return chapterNames[chapterId] || chapterId;
  }

  /**
   * 批量分析多份病历
   * @param {Array} records - 病历记录数组
   * @param {Array} rules - 规则数组（可选）
   * @returns {Object} 批量分析结果
   */
  batchAnalyze(records, rules = []) {
    const results = {
      totalRecords: records.length,
      analyzedRecords: 0,
      totalMissingFields: 0,
      recordsWithIssues: 0,
      details: [],
      summary: {
        byDepartment: {},
        byDoctor: {},
        byChapter: {},
        overallScore: 0
      }
    };

    for (const record of records) {
      // 支持对象或PatientRecord实例
      const patientRecord = record instanceof PatientRecord
        ? record
        : new PatientRecord(record);

      const analysis = this.analyzeChapterCompleteness(patientRecord);
      results.analyzedRecords++;
      results.totalMissingFields += analysis.summary.missingFieldsCount;

      if (analysis.summary.incompleteChapters > 0) {
        results.recordsWithIssues++;
      }

      results.details.push(analysis);

      // 按科室统计
      if (patientRecord.departmentId) {
        const deptId = patientRecord.departmentId;
        if (!results.summary.byDepartment[deptId]) {
          results.summary.byDepartment[deptId] = {
            departmentId: deptId,
            departmentName: patientRecord.departmentName || deptId,
            totalRecords: 0,
            recordsWithIssues: 0,
            totalMissingFields: 0,
            averageScore: 0
          };
        }
        const deptStats = results.summary.byDepartment[deptId];
        deptStats.totalRecords++;
        deptStats.totalMissingFields += analysis.summary.missingFieldsCount;
        if (analysis.summary.incompleteChapters > 0) {
          deptStats.recordsWithIssues++;
        }
      }

      // 按医生统计
      if (patientRecord.doctorId) {
        const doctorId = patientRecord.doctorId;
        if (!results.summary.byDoctor[doctorId]) {
          results.summary.byDoctor[doctorId] = {
            doctorId: doctorId,
            doctorName: patientRecord.doctorName || doctorId,
            totalRecords: 0,
            recordsWithIssues: 0,
            totalMissingFields: 0,
            averageScore: 0
          };
        }
        const doctorStats = results.summary.byDoctor[doctorId];
        doctorStats.totalRecords++;
        doctorStats.totalMissingFields += analysis.summary.missingFieldsCount;
        if (analysis.summary.incompleteChapters > 0) {
          doctorStats.recordsWithIssues++;
        }
      }

      // 按章节统计
      for (const chapterId of Object.keys(analysis.chapters)) {
        if (!results.summary.byChapter[chapterId]) {
          results.summary.byChapter[chapterId] = {
            chapterId: chapterId,
            chapterName: analysis.chapters[chapterId].chapterName,
            totalRecords: 0,
            incompleteRecords: 0,
            missingFieldsCount: 0
          };
        }
        const chapterStats = results.summary.byChapter[chapterId];
        chapterStats.totalRecords++;
        if (!analysis.chapters[chapterId].isComplete) {
          chapterStats.incompleteRecords++;
          chapterStats.missingFieldsCount += analysis.chapters[chapterId].emptyFieldsCount;
        }
      }
    }

    // 计算平均分
    if (results.analyzedRecords > 0) {
      const totalScore = results.details.reduce(
        (sum, d) => sum + d.summary.overallScore, 0
      );
      results.summary.overallScore = Math.round(totalScore / results.analyzedRecords);

      // 计算科室平均分
      for (const deptId of Object.keys(results.summary.byDepartment)) {
        const dept = results.summary.byDepartment[deptId];
        dept.averageScore = dept.totalRecords > 0
          ? Math.round((dept.totalRecords - dept.recordsWithIssues) / dept.totalRecords * 100)
          : 100;
      }

      // 计算医生平均分
      for (const doctorId of Object.keys(results.summary.byDoctor)) {
        const doctor = results.summary.byDoctor[doctorId];
        doctor.averageScore = doctor.totalRecords > 0
          ? Math.round((doctor.totalRecords - doctor.recordsWithIssues) / doctor.totalRecords * 100)
          : 100;
      }
    }

    return results;
  }
}

module.exports = ChapterDetector;