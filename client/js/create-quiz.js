const user=initProtectedPage();let activeQuiz=null,questionCount=0;
if(user)initializeCreator();
async function initializeCreator(){
  const subjectSelect=document.getElementById('subject-id');
  try{const data=await apiRequest(API.subjects);const subjects=normalizeArray(data,['subjects','items','data']);subjectSelect.innerHTML=subjects.length?'<option value="">Select a subject</option>'+subjects.map(s=>`<option value="${s.id}">${escapeHTML(s.name)}</option>`).join(''):'<option value="">No subjects available — ask the backend team to add subjects</option>';}
  catch(e){subjectSelect.innerHTML='<option value="">Could not load subjects</option>';showMessage(document.getElementById('page-alert'),e.message,'error');}
  addOptionRow();addOptionRow();
  try{const categories=await apiRequest(API.opentdbCategories);const rows=normalizeArray(categories,['trivia_categories','categories','results']);document.getElementById('trivia-category').innerHTML='<option value="">Any category</option>'+rows.map(c=>`<option value="${c.id}">${escapeHTML(c.name)}</option>`).join('');}catch{}
  const quizId=getParam('quiz_id');if(quizId){await loadExistingQuiz(quizId);}
}
document.getElementById('add-subject').addEventListener('click',async()=>{const name=prompt('Enter the new subject name:');if(!name||name.trim().length<2)return;try{const subject=await apiRequest(API.subjects,{method:'POST',body:{name:name.trim(),description:null}});const option=document.createElement('option');option.value=subject.id;option.textContent=subject.name;document.getElementById('subject-id').appendChild(option);document.getElementById('subject-id').value=subject.id;showMessage(document.getElementById('create-alert'),'Subject added.','success');}catch(e){showMessage(document.getElementById('create-alert'),e.message,'error');}});
document.getElementById('quiz-form').addEventListener('submit',async(e)=>{
  e.preventDefault();const alert=document.getElementById('create-alert');clearMessage(alert);
  const title=document.getElementById('title').value.trim(),subject_id=Number(document.getElementById('subject-id').value),description=document.getElementById('description').value.trim()||null,durationRaw=document.getElementById('duration').value,is_public=document.getElementById('visibility').value==='true';
  if(!subject_id)return showMessage(alert,'Select a subject before creating the quiz.','error');
  const body={title,subject_id,description,is_public,duration_minutes:durationRaw?Number(durationRaw):null};
  const button=document.getElementById('create-quiz-button');setButtonBusy(button,true,'Creating…');
  try{const data=await apiRequest(API.quizzes+queryString({user_id:user.id}),{method:'POST',body});activeQuiz=data;document.getElementById('question-section').hidden=false;document.getElementById('created-quiz-label').textContent=`${data.title} (Quiz ID: ${data.id})`;document.getElementById('question-section').scrollIntoView({behavior:'smooth'});showMessage(alert,'Quiz created. Add at least one valid question before students attempt it.','success');}
  catch(err){showMessage(alert,err.message,'error');}finally{setButtonBusy(button,false);}
});

async function loadExistingQuiz(id){
 try{
  activeQuiz=await apiRequest(`/quizzes/${id}`+queryString({user_id:user.id}));
  document.getElementById('title').value=activeQuiz.title||'';
  document.getElementById('description').value=activeQuiz.description||'';
  document.getElementById('duration').value=activeQuiz.duration_minutes||'';
  document.getElementById('visibility').value=String(activeQuiz.is_public);
  document.getElementById('subject-id').value=activeQuiz.subject_id||'';
  document.getElementById('quiz-form').querySelector('button[type="submit"]').disabled=true;
  document.getElementById('quiz-form').insertAdjacentHTML('beforeend','<p class="help span-2">You opened an existing quiz. Its details are displayed for reference; use the question builder below to add more questions.</p>');
  document.getElementById('question-section').hidden=false;
  document.getElementById('created-quiz-label').textContent=`${activeQuiz.title} (Quiz ID: ${activeQuiz.id})`;
  const existing=normalizeArray(await apiRequest(API.quizQuestions(id)),['questions','items','data']);
  questionCount=existing.length;document.getElementById('question-total').textContent=`${questionCount} question(s) already added`;
  document.getElementById('question-list').innerHTML=existing.map((q,i)=>`<p class="notice">${i+1}. ${escapeHTML(q.question_text)}</p>`).join('');
 }catch(e){showMessage(document.getElementById('create-alert'),`Could not open this quiz: ${e.message}`,'error');}
}

function addOptionRow(text='') {const container=document.getElementById('options-container');const row=document.createElement('div');row.className='option-row';row.innerHTML=`<input class="option-text" maxlength="1000" placeholder="Answer option" value="${escapeHTML(text)}" required><label><input type="checkbox" class="option-correct"> Correct</label><button type="button" class="ghost small remove-option">Remove</button>`;row.querySelector('.remove-option').addEventListener('click',()=>{if(container.children.length>2)row.remove();else showMessage(document.getElementById('create-alert'),'A question must have at least two options.','warning');});container.appendChild(row);}
document.getElementById('add-option').addEventListener('click',()=>addOptionRow());
document.getElementById('question-type').addEventListener('change',()=>{const multiple=document.getElementById('question-type').value==='multiple_choice';document.querySelectorAll('.option-correct').forEach(c=>{if(!multiple&&c.checked){document.querySelectorAll('.option-correct').forEach(x=>x.checked=false);}});});
document.getElementById('options-container').addEventListener('change',(e)=>{if(e.target.classList.contains('option-correct')&&document.getElementById('question-type').value==='single_choice'&&e.target.checked){document.querySelectorAll('.option-correct').forEach(c=>{if(c!==e.target)c.checked=false;});}});
document.getElementById('question-form').addEventListener('submit',async(e)=>{
 e.preventDefault();if(!activeQuiz)return showMessage(document.getElementById('create-alert'),'Create the quiz first.','error');
 const question_type=document.getElementById('question-type').value,options=[...document.querySelectorAll('.option-row')].map(row=>({option_text:row.querySelector('.option-text').value.trim(),is_correct:row.querySelector('.option-correct').checked}));
 const correct=options.filter(o=>o.is_correct).length;if(options.some(o=>!o.option_text))return showMessage(document.getElementById('create-alert'),'Fill in every answer option.','error');
 if(question_type==='single_choice'&&correct!==1)return showMessage(document.getElementById('create-alert'),'Select exactly one correct answer for a single-choice question.','error');
 if(question_type==='multiple_choice'&&correct<2)return showMessage(document.getElementById('create-alert'),'Select at least two correct answers for a multiple-choice question.','error');
 const button=document.getElementById('add-question-button');setButtonBusy(button,true,'Saving question…');
 try{await apiRequest(API.quizQuestions(activeQuiz.id),{method:'POST',body:{question_text:document.getElementById('question-text').value.trim(),question_type,options}});questionCount++;document.getElementById('question-total').textContent=`${questionCount} question(s) added`;document.getElementById('question-list').insertAdjacentHTML('beforeend',`<p class="notice notice-success">Question ${questionCount} saved.</p>`);document.getElementById('question-form').reset();document.getElementById('options-container').innerHTML='';addOptionRow();addOptionRow();}
 catch(err){showMessage(document.getElementById('create-alert'),err.message,'error');}finally{setButtonBusy(button,false);}
});
document.getElementById('fetch-trivia').addEventListener('click',async()=>{
 if(!activeQuiz)return showMessage(document.getElementById('create-alert'),'Create a quiz first, then import questions into it.','warning');
 const params={amount:document.getElementById('trivia-count').value,category:document.getElementById('trivia-category').value,difficulty:document.getElementById('trivia-difficulty').value,type:'multiple'};
 try{const preview=await apiRequest('/opentdb/questions'+queryString(params));const rows=normalizeArray(preview,['results','questions','data']);document.getElementById('trivia-preview').innerHTML=rows.length?`<p class="notice">The API returned ${rows.length} trivia questions for these filters. Import them into quiz #${activeQuiz.id}?</p><button id="import-trivia" type="button">Import questions into this quiz</button>`:'<p class="muted">No questions returned.</p>';document.getElementById('import-trivia')?.addEventListener('click',async()=>{try{const imported=await apiRequest(`/opentdb/import/${activeQuiz.id}`+queryString(params),{method:'POST'});showMessage(document.getElementById('create-alert'),imported.message||'Trivia import request completed. Refresh the quiz question list to confirm.','success');}catch(e){showMessage(document.getElementById('create-alert'),e.message,'error');}});}catch(e){showMessage(document.getElementById('create-alert'),e.message,'error');}
});
document.getElementById('upload-quiz').addEventListener('click',async()=>{
 if(!activeQuiz)return showMessage(document.getElementById('create-alert'),'Create the quiz first.','warning');const file=document.getElementById('quiz-file').files[0];if(!file)return showMessage(document.getElementById('create-alert'),'Choose a PDF, DOCX or XLSX file.','error');if(file.size>10*1024*1024)return showMessage(document.getElementById('create-alert'),'The file exceeds the documented 10 MB limit.','error');
 const form=new FormData();form.append('file',file);form.append('title',activeQuiz.title);form.append('subject_id',activeQuiz.subject_id);form.append('user_id',user.id);form.append('description',activeQuiz.description||'');form.append('duration_minutes',activeQuiz.duration_minutes||'');form.append('is_public',String(activeQuiz.is_public));
 try{const result=await apiRequest(API.uploadQuiz,{method:'POST',body:form});showMessage(document.getElementById('create-alert'),result.message||'Quiz file uploaded and imported.','success');}catch(e){showMessage(document.getElementById('create-alert'),e.message,'error');}
});
