/**
 * 告警存储单元测试
 */
const { describe, it, after } = require('node:test');
const assert = require('node:assert');
const path = require('path');
const fs = require('fs');

const AlertStorage = require('../src/storage/AlertStorage');

describe('AlertStorage', () => {
  const testDbPath = path.join(__dirname, 'test-alerts.db');

  // 清理测试数据库
  after(() => {
    try {
      if (fs.existsSync(testDbPath)) {
        fs.unlinkSync(testDbPath);
      }
    } catch (e) {
      // ignore cleanup errors
    }
  });

  // 创建独立存储的辅助函数
  const createFreshStorage = () => {
    if (fs.existsSync(testDbPath)) {
      fs.unlinkSync(testDbPath);
    }
    const storage = new AlertStorage(testDbPath);
    storage.init();
    return storage;
  };

  describe('init()', () => {
    it('should create database file', () => {
      const storage = createFreshStorage();
      try {
        assert.ok(fs.existsSync(testDbPath), 'database file should exist');
      } finally {
        storage.close();
      }
    });

    it('should create alerts table', () => {
      const storage = createFreshStorage();
      try {
        const stmt = storage.db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='alerts'");
        const table = stmt.get();
        assert.ok(table, 'alerts table should exist');
      } finally {
        storage.close();
      }
    });

    it('should create indexes', () => {
      const storage = createFreshStorage();
      try {
        const stmt = storage.db.prepare("SELECT name FROM sqlite_master WHERE type='index'");
        const indexes = stmt.all();
        assert.ok(indexes.length >= 4, 'should have at least 4 indexes');
      } finally {
        storage.close();
      }
    });
  });

  describe('createAlert()', () => {
    it('should create alert with required fields', () => {
      const storage = createFreshStorage();
      try {
        const alertData = {
          id: 'test-alert-1',
          patientId: 'patient1',
          doctorId: 'doctor1',
          chapterId: 'present_illness',
          fieldId: 'illnessDescription',
          message: 'missing illness description'
        };

        const alert = storage.createAlert(alertData);

        assert.strictEqual(alert.id, 'test-alert-1');
        assert.strictEqual(alert.patientId, 'patient1');
        assert.strictEqual(alert.doctorId, 'doctor1');
        assert.strictEqual(alert.status, 'pending');
      } finally {
        storage.close();
      }
    });

    it('should set default severity to warning', () => {
      const storage = createFreshStorage();
      try {
        const alertData = {
          id: 'test-alert-2',
          patientId: 'patient1',
          doctorId: 'doctor1',
          chapterId: 'present_illness',
          fieldId: 'illnessDescription'
        };

        const alert = storage.createAlert(alertData);
        assert.strictEqual(alert.severity, 'warning');
      } finally {
        storage.close();
      }
    });

    it('should store created_at timestamp', () => {
      const storage = createFreshStorage();
      try {
        const alertData = {
          id: 'test-alert-3',
          patientId: 'patient1',
          doctorId: 'doctor1',
          chapterId: 'present_illness',
          fieldId: 'illnessDescription'
        };

        const alert = storage.createAlert(alertData);
        assert.ok(alert.createdAt, 'should have createdAt');
      } finally {
        storage.close();
      }
    });
  });

  describe('getAlerts()', () => {
    it('should return empty array when no alerts exist', () => {
      const storage = createFreshStorage();
      try {
        const alerts = storage.getAlerts({});
        assert.ok(Array.isArray(alerts));
        assert.strictEqual(alerts.length, 0);
      } finally {
        storage.close();
      }
    });

    it('should return all alerts', () => {
      const storage = createFreshStorage();
      try {
        storage.createAlert({ id: 'alert1', patientId: 'p1', doctorId: 'd1', chapterId: 'c1', fieldId: 'f1' });
        storage.createAlert({ id: 'alert2', patientId: 'p2', doctorId: 'd2', chapterId: 'c2', fieldId: 'f2' });

        const alerts = storage.getAlerts({});
        assert.strictEqual(alerts.length, 2);
      } finally {
        storage.close();
      }
    });

    it('should filter by status', () => {
      const storage = createFreshStorage();
      try {
        storage.createAlert({ id: 'alert1', patientId: 'p1', doctorId: 'd1', chapterId: 'c1', fieldId: 'f1', status: 'pending' });
        storage.createAlert({ id: 'alert2', patientId: 'p2', doctorId: 'd2', chapterId: 'c2', fieldId: 'f2', status: 'acknowledged' });

        const pendingAlerts = storage.getAlerts({ status: 'pending' });
        assert.strictEqual(pendingAlerts.length, 1);
        assert.strictEqual(pendingAlerts[0].status, 'pending');
      } finally {
        storage.close();
      }
    });

    it('should filter by departmentId', () => {
      const storage = createFreshStorage();
      try {
        storage.createAlert({ id: 'alert1', patientId: 'p1', doctorId: 'd1', chapterId: 'c1', fieldId: 'f1', departmentId: 'dept1' });
        storage.createAlert({ id: 'alert2', patientId: 'p2', doctorId: 'd2', chapterId: 'c2', fieldId: 'f2', departmentId: 'dept2' });

        const dept1Alerts = storage.getAlerts({ departmentId: 'dept1' });
        assert.strictEqual(dept1Alerts.length, 1);
      } finally {
        storage.close();
      }
    });

    it('should limit results', () => {
      const storage = createFreshStorage();
      try {
        storage.createAlert({ id: 'alert1', patientId: 'p1', doctorId: 'd1', chapterId: 'c1', fieldId: 'f1' });
        storage.createAlert({ id: 'alert2', patientId: 'p2', doctorId: 'd2', chapterId: 'c2', fieldId: 'f2' });

        const alerts = storage.getAlerts({ limit: 1 });
        assert.strictEqual(alerts.length, 1);
      } finally {
        storage.close();
      }
    });
  });

  describe('getAlertById()', () => {
    it('should return alert when exists', () => {
      const storage = createFreshStorage();
      try {
        storage.createAlert({ id: 'alert1', patientId: 'p1', doctorId: 'd1', chapterId: 'c1', fieldId: 'f1' });

        const alert = storage.getAlertById('alert1');
        assert.ok(alert, 'should return alert');
        assert.strictEqual(alert.id, 'alert1');
      } finally {
        storage.close();
      }
    });

    it('should return null when not exists', () => {
      const storage = createFreshStorage();
      try {
        const alert = storage.getAlertById('non_existent');
        assert.strictEqual(alert, null);
      } finally {
        storage.close();
      }
    });
  });

  describe('updateAlertStatus()', () => {
    it('should update alert status', () => {
      const storage = createFreshStorage();
      try {
        storage.createAlert({ id: 'alert1', patientId: 'p1', doctorId: 'd1', chapterId: 'c1', fieldId: 'f1' });

        const result = storage.updateAlertStatus('alert1', 'acknowledged');
        assert.strictEqual(result, true);

        const alert = storage.getAlertById('alert1');
        assert.strictEqual(alert.status, 'acknowledged');
      } finally {
        storage.close();
      }
    });

    it('should return false for non-existent alert', () => {
      const storage = createFreshStorage();
      try {
        const result = storage.updateAlertStatus('non_existent', 'acknowledged');
        assert.strictEqual(result, false);
      } finally {
        storage.close();
      }
    });
  });

  describe('acknowledgeAlert()', () => {
    it('should acknowledge alert', () => {
      const storage = createFreshStorage();
      try {
        storage.createAlert({ id: 'alert1', patientId: 'p1', doctorId: 'd1', chapterId: 'c1', fieldId: 'f1' });

        const result = storage.acknowledgeAlert('alert1', 'user1');
        assert.strictEqual(result, true);

        const alert = storage.getAlertById('alert1');
        assert.strictEqual(alert.status, 'acknowledged');
        assert.ok(alert.acknowledgedAt);
      } finally {
        storage.close();
      }
    });
  });

  describe('getPendingCount()', () => {
    it('should return 0 when no pending alerts', () => {
      const storage = createFreshStorage();
      try {
        const count = storage.getPendingCount({});
        assert.strictEqual(count, 0);
      } finally {
        storage.close();
      }
    });

    it('should return count of pending alerts', () => {
      const storage = createFreshStorage();
      try {
        storage.createAlert({ id: 'alert1', patientId: 'p1', doctorId: 'd1', chapterId: 'c1', fieldId: 'f1', status: 'pending' });
        storage.createAlert({ id: 'alert2', patientId: 'p2', doctorId: 'd2', chapterId: 'c2', fieldId: 'f2', status: 'acknowledged' });

        const count = storage.getPendingCount({});
        assert.strictEqual(count, 1);
      } finally {
        storage.close();
      }
    });

    it('should filter by department', () => {
      const storage = createFreshStorage();
      try {
        storage.createAlert({ id: 'alert1', patientId: 'p1', doctorId: 'd1', chapterId: 'c1', fieldId: 'f1', departmentId: 'dept1' });
        storage.createAlert({ id: 'alert2', patientId: 'p2', doctorId: 'd2', chapterId: 'c2', fieldId: 'f2', departmentId: 'dept2' });

        const count = storage.getPendingCount({ departmentId: 'dept1' });
        assert.strictEqual(count, 1);
      } finally {
        storage.close();
      }
    });
  });

  describe('batchCreateAlerts()', () => {
    it('should batch create alerts', () => {
      const storage = createFreshStorage();
      try {
        const alerts = [
          { id: 'alert1', patientId: 'p1', doctorId: 'd1', chapterId: 'c1', fieldId: 'f1' },
          { id: 'alert2', patientId: 'p2', doctorId: 'd2', chapterId: 'c2', fieldId: 'f2' }
        ];

        const count = storage.batchCreateAlerts(alerts);
        assert.strictEqual(count, 2);

        const allAlerts = storage.getAlerts({});
        assert.strictEqual(allAlerts.length, 2);
      } finally {
        storage.close();
      }
    });
  });

  describe('deleteAlert()', () => {
    it('should delete existing alert', () => {
      const storage = createFreshStorage();
      try {
        storage.createAlert({ id: 'alert1', patientId: 'p1', doctorId: 'd1', chapterId: 'c1', fieldId: 'f1' });

        const result = storage.deleteAlert('alert1');
        assert.strictEqual(result, true);

        const alert = storage.getAlertById('alert1');
        assert.strictEqual(alert, null);
      } finally {
        storage.close();
      }
    });

    it('should return false for non-existent alert', () => {
      const storage = createFreshStorage();
      try {
        const result = storage.deleteAlert('non_existent');
        assert.strictEqual(result, false);
      } finally {
        storage.close();
      }
    });
  });
});