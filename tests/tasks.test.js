const request = require('supertest');
const app = require('../src/app');
const Task = require('../src/models/task');

process.env.API_KEYS = 'alice:alice-test-key,bob:bob-test-key';

const asUser = (key) => ({
  get: (url) => request(app).get(url).set('Authorization', `Bearer ${key}`),
  post: (url) => request(app).post(url).set('Authorization', `Bearer ${key}`),
  patch: (url) => request(app).patch(url).set('Authorization', `Bearer ${key}`),
  delete: (url) => request(app).delete(url).set('Authorization', `Bearer ${key}`)
});

const api = asUser('alice-test-key');
const bob = asUser('bob-test-key');

describe('Task API', () => {
  // Reset tasks before each test
  beforeEach(() => {
    Task.reset();
  });

  // ==========================================
  // US-1: Create a Task (POST /tasks)
  // ==========================================
  describe('POST /tasks', () => {
    it('should create a task with title and description', async () => {
      const response = await api.post('/tasks')
        .send({ title: 'Test Task', description: 'Test Description' });

      expect(response.status).toBe(201);
      expect(response.body).toHaveProperty('id');
      expect(response.body.title).toBe('Test Task');
      expect(response.body.description).toBe('Test Description');
      expect(response.body.completed).toBe(false);
      expect(response.body.priority).toBe('medium');
      expect(response.body).toHaveProperty('createdAt');
      expect(response.body).toHaveProperty('updatedAt');
    });

    it('should create a task with only title (description optional)', async () => {
      const response = await api.post('/tasks')
        .send({ title: 'Task Without Description' });

      expect(response.status).toBe(201);
      expect(response.body.title).toBe('Task Without Description');
      expect(response.body.description).toBe('');
    });

    it('should create a task with custom priority', async () => {
      const response = await api.post('/tasks')
        .send({ title: 'High Priority Task', priority: 'high' });

      expect(response.status).toBe(201);
      expect(response.body.priority).toBe('high');
    });

    it('should return 400 if title is missing', async () => {
      const response = await api.post('/tasks')
        .send({ description: 'No title provided' });

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('error');
    });

    it('should return 400 if title is empty string', async () => {
      const response = await api.post('/tasks')
        .send({ title: '   ' });

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('error');
    });

    it('should return 400 for invalid priority', async () => {
      const response = await api.post('/tasks')
        .send({ title: 'Task', priority: 'invalid' });

      expect(response.status).toBe(400);
      expect(response.body.error).toContain('Invalid priority');
    });
  });

  // ==========================================
  // US-2: List All Tasks (GET /tasks)
  // ==========================================
  describe('GET /tasks', () => {
    it('should return empty array when no tasks exist', async () => {
      const response = await api.get('/tasks');

      expect(response.status).toBe(200);
      expect(response.body).toEqual([]);
    });

    it('should return all tasks', async () => {
      // Create some tasks first
      await api.post('/tasks').send({ title: 'Task 1' });
      await api.post('/tasks').send({ title: 'Task 2' });
      await api.post('/tasks').send({ title: 'Task 3' });

      const response = await api.get('/tasks');

      expect(response.status).toBe(200);
      expect(response.body).toHaveLength(3);
      expect(response.body[0].title).toBe('Task 1');
      expect(response.body[1].title).toBe('Task 2');
      expect(response.body[2].title).toBe('Task 3');
    });

    it('should return tasks with all required fields', async () => {
      await api.post('/tasks').send({ title: 'Complete Task' });

      const response = await api.get('/tasks');

      expect(response.status).toBe(200);
      const task = response.body[0];
      expect(task).toHaveProperty('id');
      expect(task).toHaveProperty('title');
      expect(task).toHaveProperty('description');
      expect(task).toHaveProperty('completed');
      expect(task).toHaveProperty('priority');
      expect(task).toHaveProperty('createdAt');
      expect(task).toHaveProperty('updatedAt');
    });
  });

  // ==========================================
  // US-3: View Single Task (GET /tasks/:id)
  // ==========================================
  describe('GET /tasks/:id', () => {
    it('should return a task by ID', async () => {
      const createResponse = await api.post('/tasks')
        .send({ title: 'Find Me', description: 'I can be found' });

      const taskId = createResponse.body.id;

      const response = await api.get(`/tasks/${taskId}`);

      expect(response.status).toBe(200);
      expect(response.body.id).toBe(taskId);
      expect(response.body.title).toBe('Find Me');
      expect(response.body.description).toBe('I can be found');
    });

    it('should return 404 for non-existent task', async () => {
      const response = await api.get('/tasks/999');

      expect(response.status).toBe(404);
      expect(response.body.error).toBe('Task not found');
    });

    it('should return 400 for invalid task ID', async () => {
      const response = await api.get('/tasks/invalid');

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Invalid task ID');
    });
  });

  // ==========================================
  // US-4: Update a Task (PATCH /tasks/:id)
  // ==========================================
  describe('PATCH /tasks/:id', () => {
    it('should update task title', async () => {
      const createResponse = await api.post('/tasks')
        .send({ title: 'Original Title' });

      const taskId = createResponse.body.id;

      const response = await api.patch(`/tasks/${taskId}`)
        .send({ title: 'Updated Title' });

      expect(response.status).toBe(200);
      expect(response.body.title).toBe('Updated Title');
    });

    it('should mark task as completed', async () => {
      const createResponse = await api.post('/tasks')
        .send({ title: 'Complete Me' });

      const taskId = createResponse.body.id;

      const response = await api.patch(`/tasks/${taskId}`)
        .send({ completed: true });

      expect(response.status).toBe(200);
      expect(response.body.completed).toBe(true);
    });

    it('should update task priority', async () => {
      const createResponse = await api.post('/tasks')
        .send({ title: 'Priority Task' });

      const taskId = createResponse.body.id;

      const response = await api.patch(`/tasks/${taskId}`)
        .send({ priority: 'high' });

      expect(response.status).toBe(200);
      expect(response.body.priority).toBe('high');
    });

    it('should return 404 for non-existent task', async () => {
      const response = await api.patch('/tasks/999')
        .send({ title: 'Updated' });

      expect(response.status).toBe(404);
    });

    it('should return 400 for invalid priority', async () => {
      const createResponse = await api.post('/tasks')
        .send({ title: 'Task' });

      const response = await api.patch(`/tasks/${createResponse.body.id}`)
        .send({ priority: 'invalid' });

      expect(response.status).toBe(400);
    });
  });

  // ==========================================
  // US-5: Delete a Task (DELETE /tasks/:id)
  // ==========================================
  describe('DELETE /tasks/:id', () => {
    it('should delete a task', async () => {
      const createResponse = await api.post('/tasks')
        .send({ title: 'Delete Me' });

      const taskId = createResponse.body.id;

      const deleteResponse = await api.delete(`/tasks/${taskId}`);
      expect(deleteResponse.status).toBe(204);

      // Verify task is gone
      const getResponse = await api.get(`/tasks/${taskId}`);
      expect(getResponse.status).toBe(404);
    });

    it('should return 404 for non-existent task', async () => {
      const response = await api.delete('/tasks/999');

      expect(response.status).toBe(404);
    });

    it('should return 400 for invalid task ID', async () => {
      const response = await api.delete('/tasks/invalid');

      expect(response.status).toBe(400);
    });
  });

  // ==========================================
  // Authentication
  // ==========================================
  describe('Authentication', () => {
    const routes = [
      ['get', '/tasks'],
      ['get', '/tasks/1'],
      ['post', '/tasks'],
      ['patch', '/tasks/1'],
      ['delete', '/tasks/1']
    ];

    it.each(routes)('should return 401 for %s %s without credentials', async (method, url) => {
      const response = await request(app)[method](url).send({ title: 'x' });

      expect(response.status).toBe(401);
      expect(response.body.error).toBe('Unauthorized');
    });

    it.each(routes)('should return 401 for %s %s with an invalid token', async (method, url) => {
      const response = await request(app)[method](url)
        .set('Authorization', 'Bearer wrong-key')
        .send({ title: 'x' });

      expect(response.status).toBe(401);
    });

    it('should return 401 for a non-Bearer scheme', async () => {
      const response = await request(app)
        .get('/tasks')
        .set('Authorization', 'Basic alice-test-key');

      expect(response.status).toBe(401);
    });

    it('should accept a case-insensitive scheme and extra whitespace', async () => {
      const response = await request(app)
        .get('/tasks')
        .set('Authorization', 'bearer   alice-test-key');

      expect(response.status).toBe(200);
    });

    it('should reject a key shared by multiple users', async () => {
      const saved = process.env.API_KEYS;
      process.env.API_KEYS = 'alice:shared-key,bob:shared-key';
      try {
        const response = await asUser('shared-key').get('/tasks');
        expect(response.status).toBe(401);
      } finally {
        process.env.API_KEYS = saved;
      }
    });

    it('should not create a task without credentials', async () => {
      await request(app).post('/tasks').send({ title: 'Anonymous' });

      const response = await api.get('/tasks');
      expect(response.body).toEqual([]);
    });

    it('should return 401 when no API keys are configured', async () => {
      const saved = process.env.API_KEYS;
      delete process.env.API_KEYS;
      try {
        const response = await api.get('/tasks');
        expect(response.status).toBe(401);
      } finally {
        process.env.API_KEYS = saved;
      }
    });
  });

  // ==========================================
  // Task Ownership
  // ==========================================
  describe('Task ownership', () => {
    let aliceTaskId;

    beforeEach(async () => {
      const response = await api.post('/tasks').send({ title: 'Alice Task' });
      aliceTaskId = response.body.id;
    });

    it('should not list another user\'s tasks', async () => {
      const response = await bob.get('/tasks');

      expect(response.status).toBe(200);
      expect(response.body).toEqual([]);
    });

    it('should return 404 when reading another user\'s task', async () => {
      const response = await bob.get(`/tasks/${aliceTaskId}`);

      expect(response.status).toBe(404);
    });

    it('should return 404 when updating another user\'s task', async () => {
      const response = await bob.patch(`/tasks/${aliceTaskId}`).send({ title: 'Hijacked' });
      expect(response.status).toBe(404);

      const check = await api.get(`/tasks/${aliceTaskId}`);
      expect(check.body.title).toBe('Alice Task');
    });

    it('should return 404 when deleting another user\'s task', async () => {
      const response = await bob.delete(`/tasks/${aliceTaskId}`);
      expect(response.status).toBe(404);

      const check = await api.get(`/tasks/${aliceTaskId}`);
      expect(check.status).toBe(200);
    });
  });

  // ==========================================
  // Health Check Endpoint
  // ==========================================
  describe('GET /health', () => {
    it('should return healthy status', async () => {
      const response = await request(app).get('/health');

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('healthy');
      expect(response.body).toHaveProperty('timestamp');
    });
  });
});

describe('Task input and resource limits', () => {
  beforeEach(() => {
    Task.reset();
  });

  it('should return 400 if description is an object on create', async () => {
    const response = await api
      .post('/tasks')
      .send({ title: 'Task', description: { nested: { deep: 'x' } } });

    expect(response.status).toBe(400);
    expect(response.body).toHaveProperty('error');
    expect(Task.findAll('alice')).toHaveLength(0);
  });

  it('should return 400 if description exceeds max length on create', async () => {
    const response = await api
      .post('/tasks')
      .send({ title: 'Task', description: 'a'.repeat(Task.MAX_DESCRIPTION_LENGTH + 1) });

    expect(response.status).toBe(400);
    expect(Task.findAll('alice')).toHaveLength(0);
  });

  it('should accept description at max length on create', async () => {
    const response = await api
      .post('/tasks')
      .send({ title: 'Task', description: 'a'.repeat(Task.MAX_DESCRIPTION_LENGTH) });

    expect(response.status).toBe(201);
  });

  it('should return 400 if title exceeds max length on create', async () => {
    const response = await api
      .post('/tasks')
      .send({ title: 'a'.repeat(Task.MAX_TITLE_LENGTH + 1) });

    expect(response.status).toBe(400);
    expect(Task.findAll('alice')).toHaveLength(0);
  });

  it('should return 400 if title is padded past max length on create', async () => {
    const response = await api
      .post('/tasks')
      .send({ title: `Task${' '.repeat(Task.MAX_TITLE_LENGTH)}` });

    expect(response.status).toBe(400);
    expect(Task.findAll('alice')).toHaveLength(0);
  });

  it('should return 400 for object or oversized description on update', async () => {
    const task = Task.create({ title: 'Task' }, 'alice');

    const objectResponse = await api
      .patch(`/tasks/${task.id}`)
      .send({ description: { nested: true } });
    const longResponse = await api
      .patch(`/tasks/${task.id}`)
      .send({ description: 'a'.repeat(Task.MAX_DESCRIPTION_LENGTH + 1) });

    expect(objectResponse.status).toBe(400);
    expect(longResponse.status).toBe(400);
    expect(Task.findById(task.id, 'alice').description).toBe('');
  });

  it('should return 400 if title exceeds max length on update', async () => {
    const task = Task.create({ title: 'Task' }, 'alice');

    const response = await api
      .patch(`/tasks/${task.id}`)
      .send({ title: 'a'.repeat(Task.MAX_TITLE_LENGTH + 1) });

    expect(response.status).toBe(400);
    expect(Task.findById(task.id, 'alice').title).toBe('Task');
  });

  it('should reject task creation past the task limit', async () => {
    for (let i = 0; i < Task.MAX_TASKS; i++) {
      expect(Task.create({ title: `Task ${i}` }, 'alice')).not.toBeNull();
    }
    expect(Task.create({ title: 'One too many' }, 'alice')).toBeNull();

    const response = await api
      .post('/tasks')
      .send({ title: 'One too many' });

    expect(response.status).toBe(503);
    expect(Task.findAll('alice')).toHaveLength(Task.MAX_TASKS);
  });

  it('should not let one owner at the task limit block another owner', async () => {
    for (let i = 0; i < Task.MAX_TASKS; i++) {
      Task.create({ title: `Task ${i}` }, 'alice');
    }

    const response = await bob.post('/tasks').send({ title: 'Bob task' });

    expect(response.status).toBe(201);
    expect(Task.findAll('bob')).toHaveLength(1);
  });

  it('should rate limit POST /tasks per user', async () => {
    const express = require('express');
    const taskController = require('../src/controllers/taskController');
    const { authenticate } = require('../src/middleware/auth');
    const { createTaskRateLimiter } = require('../src/middleware/rateLimiter');

    const limitedApp = express();
    limitedApp.use(express.json());
    limitedApp.post('/tasks', authenticate, createTaskRateLimiter({ limit: 2 }), taskController.createTask);

    const post = (key, title) => request(limitedApp)
      .post('/tasks')
      .set('Authorization', `Bearer ${key}`)
      .send({ title });

    const statuses = [];
    for (let i = 0; i < 3; i++) {
      statuses.push((await post('alice-test-key', `Task ${i}`)).status);
    }
    const bobResponse = await post('bob-test-key', 'Bob task');

    expect(statuses).toEqual([201, 201, 429]);
    expect(bobResponse.status).toBe(201);
    expect(Task.findAll('alice')).toHaveLength(2);
  });
});
