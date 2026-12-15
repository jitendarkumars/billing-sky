// ---- AWS Lambda behind an API Gateway WebSocket API: the same rules as the local server (core.js), stored in DynamoDB ----
'use strict';
const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
const { DynamoDBDocumentClient, GetCommand, PutCommand, ScanCommand, DeleteCommand, QueryCommand, UpdateCommand } = require('@aws-sdk/lib-dynamodb');
const { ApiGatewayManagementApiClient, PostToConnectionCommand } = require('@aws-sdk/client-apigatewaymanagementapi');
const { handle } = require('./core');

const db = DynamoDBDocumentClient.from(new DynamoDBClient({}), { marshallOptions: { removeUndefinedValues: true } });
const { PLAYERS, LIVE, WEEKS, CONNS, NAMES, POSTS } = process.env;
const now = () => Date.now(), ttl = s => Math.floor(Date.now() / 1000) + s;

async function scanAll(TableName, extra) {   // small game: a paginated scan is fine; see README for when to change this
  const out = []; let ExclusiveStartKey;
  do { const r = await db.send(new ScanCommand({ TableName, ExclusiveStartKey, ...extra })); out.push(...r.Items); ExclusiveStartKey = r.LastEvaluatedKey; } while (ExclusiveStartKey);
  return out;
}
async function queryAll(params) {
  const out = []; let ExclusiveStartKey;
  do { const r = await db.send(new QueryCommand({ ...params, ExclusiveStartKey })); out.push(...r.Items); ExclusiveStartKey = r.LastEvaluatedKey; } while (ExclusiveStartKey);
  return out;
}
// one attribute of a post changed in place (reactions and reports land at the same time without losing either)
async function postUpdate(id, UpdateExpression, names, values) {
  try {
    const r = await db.send(new UpdateCommand({ TableName: POSTS, Key: { id }, UpdateExpression, ConditionExpression: 'attribute_exists(id)',
      ExpressionAttributeNames: names, ExpressionAttributeValues: values, ReturnValues: 'ALL_NEW' }));
    return r.Attributes || null;
  } catch (e) { if (e.name === 'ConditionalCheckFailedException') return null; throw e; }
}
const store = {
  async getName(lc) { const r = await db.send(new GetCommand({ TableName: NAMES, Key: { lc } })); return r.Item ? r.Item.id : null; },
  async claimName(lc, id) {
    try { await db.send(new PutCommand({ TableName: NAMES, Item: { lc, id }, ConditionExpression: 'attribute_not_exists(lc) OR id = :id', ExpressionAttributeValues: { ':id': id } })); return true; }
    catch (e) { if (e.name === 'ConditionalCheckFailedException') return false; throw e; }
  },
  async getPlayer(id) { return (await db.send(new GetCommand({ TableName: PLAYERS, Key: { id } }))).Item || null; },
  async putPlayer(p) { await db.send(new PutCommand({ TableName: PLAYERS, Item: p })); },
  async allPlayers() { return scanAll(PLAYERS); },
  async putLive(id, l) { await db.send(new PutCommand({ TableName: LIVE, Item: { ...l, exp: ttl(60) } })); },
  async allLive() { return scanAll(LIVE, { FilterExpression: '#t > :c', ExpressionAttributeNames: { '#t': 't' }, ExpressionAttributeValues: { ':c': now() - 15000 } }); },
  async dropLive(id) { await db.send(new DeleteCommand({ TableName: LIVE, Key: { id } })); },
  async getWeek(w) { const r = await db.send(new QueryCommand({ TableName: WEEKS, KeyConditionExpression: 'wk = :w', ExpressionAttributeValues: { ':w': w } })); return r.Items.sort((a, b) => a.ms - b.ms).slice(0, 20).map(({ id, ms, name, state }) => ({ id, ms, name, state })); },
  async putWeekBest(w, id, ms, name, state) {
    try { await db.send(new UpdateCommand({ TableName: WEEKS, Key: { wk: w, id }, UpdateExpression: 'SET ms = :ms, #n = :n, st = :s, exp = :e',
      ConditionExpression: 'attribute_not_exists(ms) OR ms > :ms', ExpressionAttributeNames: { '#n': 'name' }, ExpressionAttributeValues: { ':ms': ms, ':n': name, ':s': state || '', ':e': ttl(86400 * 120) } })); }
    catch (e) { if (e.name !== 'ConditionalCheckFailedException') throw e; }
  },
  // Bharat Vijay: the Weeks table at wk = 2e6 + week holds a row per fort ('f' + world) and per club ('c' + club, points
  // added atomically so two captures at once both count)
  async getForts(week) {
    const rows = await queryAll({ TableName: WEEKS, KeyConditionExpression: 'wk = :w', ExpressionAttributeValues: { ':w': 2e6 + week } }), out = { forts: {}, pts: {} };
    for (const r of rows) { if (r.id[0] === 'f') out.forts[r.id.slice(1)] = { c: r.c, t0: r.t0, by: r.by }; else if (r.id[0] === 'c') out.pts[r.id.slice(1)] = r.pts || 0; }
    return out;
  },
  async putFort(week, w, f) { await db.send(new PutCommand({ TableName: WEEKS, Item: { wk: 2e6 + week, id: 'f' + w, c: f.c, t0: f.t0, by: f.by, exp: ttl(86400 * 60) } })); },
  async addClubPts(week, c, n) { await db.send(new UpdateCommand({ TableName: WEEKS, Key: { wk: 2e6 + week, id: 'c' + c }, UpdateExpression: 'ADD pts :n SET exp = :e', ExpressionAttributeValues: { ':n': n, ':e': ttl(86400 * 60) } })); },
  // shared shots: the Posts table, newest first through the byTime index (every post has g = 'all'), a pilot's own
  // through byAuthor; DynamoDB's TTL deletes a post when its exp passes
  async putPost(post) { await db.send(new PutCommand({ TableName: POSTS, Item: post })); },
  async getPost(id) { return (await db.send(new GetCommand({ TableName: POSTS, Key: { id }, ConsistentRead: true }))).Item || null; },
  async dropPost(id) { await db.send(new DeleteCommand({ TableName: POSTS, Key: { id } })); },
  async postsNew(before, n) {
    const r = await db.send(new QueryCommand({ TableName: POSTS, IndexName: 'byTime', KeyConditionExpression: 'g = :g AND #t < :b', ScanIndexForward: false, Limit: n,
      ExpressionAttributeNames: { '#t': 't' }, ExpressionAttributeValues: { ':g': 'all', ':b': before } }));
    return r.Items;
  },
  async postsSince(t) { return queryAll({ TableName: POSTS, IndexName: 'byTime', KeyConditionExpression: 'g = :g AND #t >= :t', ExpressionAttributeNames: { '#t': 't' }, ExpressionAttributeValues: { ':g': 'all', ':t': t } }); },
  async postsBy(id) { return queryAll({ TableName: POSTS, IndexName: 'byAuthor', KeyConditionExpression: '#by = :b', ExpressionAttributeNames: { '#by': 'by' }, ExpressionAttributeValues: { ':b': id } }); },
  async setReaction(id, pid, k) { return k ? postUpdate(id, 'SET rx.#p = :k', { '#p': pid }, { ':k': k }) : postUpdate(id, 'REMOVE rx.#p', { '#p': pid }, undefined); },
  async addReport(id, pid, why) { return postUpdate(id, 'SET rp.#p = :w', { '#p': pid }, { ':w': why }); },
  async setHidden(id, hide) { await postUpdate(id, 'SET #h = :h', { '#h': 'hide' }, { ':h': !!hide }); },
};

exports.handler = async event => {
  const { routeKey, connectionId, domainName, stage } = event.requestContext;
  const api = new ApiGatewayManagementApiClient({ endpoint: 'https://' + domainName + '/' + stage });
  const post = async (cid, msg) => { try { await api.send(new PostToConnectionCommand({ ConnectionId: cid, Data: JSON.stringify(msg) })); } catch (e) { if (e.name !== 'GoneException') console.error('post', e.name); } };
  if (routeKey === '$connect') { await db.send(new PutCommand({ TableName: CONNS, Item: { cid: connectionId, exp: ttl(7200) } })); return { statusCode: 200 }; }
  const conn = (await db.send(new GetCommand({ TableName: CONNS, Key: { cid: connectionId } }))).Item || { cid: connectionId };
  if (routeKey === '$disconnect') {
    if (conn.pid) await store.dropLive(conn.pid);
    await db.send(new DeleteCommand({ TableName: CONNS, Key: { cid: connectionId } }));
    return { statusCode: 200 };
  }
  if (!event.body || event.body.length > 110000) return { statusCode: 400 };
  let msg; try { msg = JSON.parse(event.body); } catch (e) { return { statusCode: 400 }; }
  const ctx = { id: conn.pid || null };
  const out = await handle(store, ctx, msg);
  if (ctx.id && ctx.id !== conn.pid) {   // hello bound this connection to a pilot: remember both ways
    await db.send(new PutCommand({ TableName: CONNS, Item: { cid: connectionId, pid: ctx.id, exp: ttl(7200) } }));
    await db.send(new UpdateCommand({ TableName: PLAYERS, Key: { id: ctx.id }, UpdateExpression: 'SET conn = :c', ExpressionAttributeValues: { ':c': connectionId } }));
  }
  if (out.reply) await post(connectionId, out.reply);
  for (const p of out.push) { const q = await store.getPlayer(p.to); if (q && q.conn) await post(q.conn, p.msg); }
  return { statusCode: 200 };
};
