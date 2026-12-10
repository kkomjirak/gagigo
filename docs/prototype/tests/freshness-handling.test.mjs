import test from 'node:test';
import assert from 'node:assert/strict';
import {createFixture} from '../js/fixtures.js';
import {validateState} from '../js/schema.js';

test('new fixture leaves freshness handling optional and unchecked',()=>{
 const state=createFixture();
 assert.equal(state.order.request.handlingTags.includes('freshness'),false);
});

test('schema accepts a draft with the freshness handling tag',()=>{
 const state=createFixture();
 state.order.request.handlingTags=[...state.order.request.handlingTags,'freshness'];
 assert.equal(validateState(state).ok,true);
});

test('schema keeps legacy drafts without freshness valid',()=>{
 const state=createFixture();
 assert.equal(validateState(state).ok,true);
});
