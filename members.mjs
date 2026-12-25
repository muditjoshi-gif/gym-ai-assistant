// Fictional test records only. Days are relative to today in India.
export const records = [
 ['Rahul Sharma','Quarterly',6,'Renewal question'],
 ['Asha Mehta','Annual',3,'English reminder'],
 ['Rohan Verma','Monthly',2,'Busy member'],
 ['Karan Malhotra','Annual',5,'Request a callback'],
 ['Aditya Sharma','Quarterly',1,'Hindi reminder'],
 ['Arjun Singh','Monthly',-12,'Expired','Expired membership'],
 ['Neha Kapoor','Trial',0,'Trial visit','Trial only'],
 ['Anjali Gupta','Annual',365,'Already renewed','Renewed'],
 ['Sakshi Jain','Trial',0,'Trial enquiry','Trial only'],
 ['Vikram Singh','Annual',4,'Opted out','Do not contact']
].map(([name,plan,days,scenario,block],id)=>({id,name,plan,days,scenario,block,first:name.split(' ')[0]}))
const offset = 330*60000
export function india(now=Date.now()){return new Date(+now+offset)}
export function date(days=0,now=Date.now()){
 return india(+now+86400000*days).toLocaleDateString('en-GB',{timeZone:'UTC',day:'numeric',month:'long',year:'numeric'})
}
export function variables(m,now=Date.now()){
 return {member_name:m.first,expiry_date:date(m.days,now)}
}
export function blocked(m,history){
 if(m.block)return m.block
 const flag = history.find(r=>r.mid===m.id && ['opt_out','wrong_number','payment_review'].includes(r.outcome))
 return flag && ({opt_out:'Do not contact',wrong_number:'Number quarantined',payment_review:'Payment under review'})[flag.outcome]
}
