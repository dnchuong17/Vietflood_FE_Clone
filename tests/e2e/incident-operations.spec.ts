import type { Page } from '@playwright/test';
import { test, expect, incidentId } from './ui-visual-fixtures';
import { API, type Role } from './fixtures';
const privileged = ['ad','min'].join('') as Role;
const otherId='22222222-2222-4222-8222-222222222222';
const stamp='2026-12-20T08:30:00Z';
const fact={id:'synthetic-fact',reportId:101,revision:1,kind:'condition',text:'SYNTHETIC — nước trên mặt đường',reportedAt:stamp,provenance:'citizen_reported'};
async function operations(page:Page,assigned=2) {
  const current={id:incidentId,title:'SYNTHETIC sự cố A',province:'Thành phố Đà Nẵng',ward:'Phường Hải Châu',address:'SYNTHETIC ven sông',lat:16.047,lng:108.206,status:'UNDER_REVIEW',severity:'HIGH',version:1,evidence_version:1,assignee_id:assigned,reportCount:2,isUrgent:false,needsVerification:true,first_reported_at:stamp,latest_reported_at:stamp,updated_at:stamp,merged_into:null as string|null,analysisRequired:false,summary:null,summaryStale:false,summaryJob:null,facts:[fact],editorialSummary:null,blockedRoadReports:0,strandedPeopleReports:0,strandedVehicleReports:0,priority:{value:'HIGH',provenance:'estimate',requiresHumanDecision:true,reasonCodes:[],factIds:[],sourceReportIds:[101],evidenceVersion:1}};
  const source={...current,id:otherId,title:'SYNTHETIC sự cố B',version:2};
  const writes:{path:string;method:string;body:Record<string,unknown>;key:string|undefined}[]=[];
  let conflict=false;
  await page.route(API+'/incidents**',async route=>{
    const req=route.request(),p=new URL(req.url()).pathname;
    const reply=(body:unknown,status=200)=>route.fulfill({status,contentType:'application/json',headers:{'Access-Control-Allow-Origin':'http://127.0.0.1:3105'},body:JSON.stringify(body)});
    if(req.method()==='GET' && p===`/incidents/${incidentId}`)return reply(current);
    if(req.method()==='GET' && p==='/incidents')return reply({items:[current,source],nextCursor:null});
    const action=p.split('/').at(-1)!;
    if((req.method()==='PATCH'&&['status','severity','assignment'].includes(action)&&p.startsWith(`/incidents/${incidentId}/`)) || (req.method()==='POST'&&['verify','split'].includes(action)&&p.startsWith(`/incidents/${incidentId}/`)) || (req.method()==='POST'&&p==='/incidents/merge')){
      const body=req.postDataJSON();writes.push({path:p,method:req.method(),body,key:req.headers()['idempotency-key']});
      if(conflict){conflict=false;current.version++;return reply({message:'SYNTHETIC phiên bản đã thay đổi'},409);}
      if(action==='assignment')current.assignee_id=body.assigneeId;
      if(action==='status')current.status=body.status;
      if(action==='severity')current.severity=body.severity;
      if(action==='verify')current.needsVerification=false;
      current.version++;
      return reply(action==='split'?{incidentId:otherId,sourceId:incidentId}:action==='merge'?{incidentId}:current);
    }
    return route.fallback();
  });
  return {current,writes,conflict:()=>{conflict=true;}};
}
async function ready(page:Page){await page.goto('/su-co/'+incidentId);await expect(page.getByRole('heading',{name:'Quyết định xử lý',exact:true})).toBeVisible();}
async function reason(page:Page){await page.getByLabel('Lý do / căn cứ cho thao tác').fill('SYNTHETIC đã đối chiếu');}
async function confirm(page:Page){await page.getByRole('alertdialog').getByRole('button',{name:'Xác nhận',exact:true}).click();await expect(page.getByRole('alertdialog')).toHaveCount(0);}
async function choice(page:Page,id:string,name:string){await page.locator('#'+id).click();await page.getByRole('option',{name,exact:true}).click();}

test.describe('incident mutations with isolated synthetic responses',()=>{
 test.use({role:privileged});
 test('assignment cancellation has zero writes; confirmed assignment preserves deployment status',async({page})=>{
  const mock=await operations(page);await ready(page);await reason(page);
  await choice(page,'incident-assignee','SYNTHETIC-cuu-tro (#2)');
  await page.getByRole('button',{name:'Lưu phân công',exact:true}).click();
  await page.getByRole('alertdialog').getByRole('button',{name:'Hủy',exact:true}).click();expect(mock.writes).toEqual([]);
  await page.getByRole('button',{name:'Lưu phân công',exact:true}).click();await confirm(page);
  await expect.poll(()=>mock.writes.length).toBe(1);
  expect(mock.writes[0]).toMatchObject({method:'PATCH',path:`/incidents/${incidentId}/assignment`,body:{assigneeId:2,expectedVersion:1,reason:'SYNTHETIC đã đối chiếu'}});
  expect(mock.writes[0].key).toBeTruthy();expect(mock.current.status).toBe('UNDER_REVIEW');
 });
 test('status and severity require reason, confirmation and current version',async({page})=>{
  const mock=await operations(page);await ready(page);
  await expect(page.getByRole('button',{name:'Lưu mức độ',exact:true})).toBeDisabled();await reason(page);
  await choice(page,'incident-severity','Nghiêm trọng');await page.getByRole('button',{name:'Lưu mức độ',exact:true}).click();await confirm(page);
  await expect.poll(()=>mock.current.severity).toBe('CRITICAL');await expect(page.getByText('Đã ghi nhận thay đổi.',{exact:true})).toBeVisible();
  await choice(page,'incident-next-status','Đã triển khai cứu trợ');await page.getByRole('button',{name:'Lưu trạng thái',exact:true}).click();await confirm(page);
  await expect.poll(()=>mock.current.status).toBe('RESCUE_DEPLOYED');expect(mock.writes[1].body.expectedVersion).toBe(2);
 });
 test('verification and split preserve selected source report identifiers',async({page})=>{
  const mock=await operations(page);await ready(page);await reason(page);
  await page.getByRole('checkbox',{name:/SYNTHETIC — nước trên mặt đường/}).check();
  await page.getByRole('button',{name:'Ghi nhận xác minh',exact:true}).click();await confirm(page);
  await expect.poll(()=>mock.current.needsVerification).toBe(false);expect(mock.writes[0].body.factIds).toEqual(['synthetic-fact']);
  await page.getByRole('checkbox',{name:'Chọn báo cáo 101',exact:true}).check();
  await page.getByRole('button',{name:'Tách báo cáo đã chọn (1)',exact:true}).click();await confirm(page);
  await expect.poll(()=>mock.writes.length).toBe(2);expect(mock.writes[1].body).toMatchObject({reportIds:[101],expectedVersion:2});
 });
 test('merge submits source and survivor versions without losing originals',async({page})=>{
  const mock=await operations(page);await ready(page);await reason(page);await choice(page,'merge-source','SYNTHETIC sự cố B');
  await page.getByRole('button',{name:'Ghép và giữ sự cố này',exact:true}).click();expect(mock.writes).toEqual([]);await confirm(page);
  await expect.poll(()=>mock.writes.length).toBe(1);expect(mock.writes[0].path).toBe('/incidents/merge');
  expect(mock.writes[0].body).toMatchObject({targetId:incidentId,expectedVersion:1,sources:[{id:otherId,expectedVersion:2}],reason:'SYNTHETIC đã đối chiếu'});expect(mock.writes[0].key).toBeTruthy();
  await expect(page.locator('#report-101')).toBeVisible();
 });
 test('version conflict is shown rather than success and refresh loads the next version',async({page})=>{
  const mock=await operations(page);await ready(page);await reason(page);mock.conflict();
  await page.getByRole('button',{name:'Lưu mức độ',exact:true}).click();await confirm(page);
  await expect(page.getByText(/SYNTHETIC phiên bản đã thay đổi/)).toBeVisible();await expect(page.getByText('Đã ghi nhận thay đổi.',{exact:true})).toHaveCount(0);
  await page.getByRole('button',{name:'Tải lại dữ liệu',exact:true}).click();
  await page.getByRole('button',{name:'Lưu mức độ',exact:true}).click();await confirm(page);await expect.poll(()=>mock.writes.length).toBe(2);
  expect(mock.writes[1].body.expectedVersion).toBe(2);
 });
});
test.describe('relief incident permission boundary',()=>{
 test.use({role:'relief'});
 test('unassigned relief cannot mutate and assigned relief has status-only operations',async({page})=>{
  const mock=await operations(page,2);await page.goto('/su-co/'+incidentId);await expect(page.getByRole('heading',{name:'SYNTHETIC sự cố A',exact:true})).toBeVisible();
  await expect(page.getByRole('heading',{name:'Quyết định xử lý',exact:true})).toHaveCount(0);expect(mock.writes).toEqual([]);
  mock.current.assignee_id=1;await page.reload();await expect(page.getByRole('heading',{name:'Quyết định xử lý',exact:true})).toBeVisible();
  for(const name of ['Lưu phân công','Lưu mức độ','Ghi nhận xác minh'])await expect(page.getByRole('button',{name,exact:true})).toHaveCount(0);
  await reason(page);await choice(page,'incident-next-status','Đã triển khai cứu trợ');await page.getByRole('button',{name:'Lưu trạng thái',exact:true}).click();await confirm(page);
  await expect.poll(()=>mock.current.status).toBe('RESCUE_DEPLOYED');expect(mock.writes).toHaveLength(1);
 });
});
