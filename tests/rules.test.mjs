import test from "node:test";
import assert from "node:assert/strict";
import {referralRateBps,commissionCents,transferableBaseBytes,nextCarryBytes,yamlScalar,bytesToGiB} from "../lib/rules.ts";
test("邀请返佣按累计消费跨越阈值计算",()=>{
  assert.equal(referralRateBps(0),1000);
  assert.equal(referralRateBps(100000),1000);
  assert.equal(referralRateBps(100001),1500);
  assert.equal(referralRateBps(500001),2000);
  assert.equal(referralRateBps(1000001),2500);
  assert.equal(referralRateBps(5000001),3000);
  assert.equal(referralRateBps(10000001),3500);
});
test("佣金以人民币分整数入账，金额向下取整",()=>{
  assert.equal(commissionCents(1999,1500),299);
  assert.equal(commissionCents(1000,1000),100);
});
test("流量继承不超过下一套餐额度",()=>{
  assert.equal(nextCarryBytes({base_bytes:100,inherited_bytes:20,used_bytes:0,can_carry:1},{base_bytes:50,can_carry:1}),50);
  assert.equal(nextCarryBytes({base_bytes:100,inherited_bytes:0,used_bytes:75,can_carry:1},{base_bytes:200,can_carry:1}),25);
});
test("继承流量本身不允许再次继承",()=>{
  assert.equal(transferableBaseBytes(100,50,140),10);
  assert.equal(nextCarryBytes({base_bytes:100,inherited_bytes:50,used_bytes:140,can_carry:1},{base_bytes:100,can_carry:1}),10);
  assert.equal(nextCarryBytes({base_bytes:100,inherited_bytes:10,used_bytes:0,can_carry:1},{base_bytes:100,can_carry:0}),0);
});
test("YAML文本不会将节点名称转换为结构",()=>{
  assert.equal(yamlScalar('a\n- malicious: yes'),'"a\\n- malicious: yes"');
  assert.equal(yamlScalar('Node: 01'),'"Node: 01"');
});
test("流量单位以GiB计算",()=>assert.equal(bytesToGiB(1073741824),"1.0"));
