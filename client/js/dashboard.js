const user = initProtectedPage();
if (user) loadDashboard();
async function loadDashboard(){
  const alert=document.getElementById('page-alert');
  try{
    const [quizData,attemptData,studentData]=await Promise.allSettled([
      apiRequest(API.quizzes+queryString({user_id:user.id})),
      apiRequest(API.userAttempts(user.id)),
      apiRequest(API.studentAnalytics(user.id))
    ]);
    const quizzes=quizData.status==='fulfilled'?normalizeArray(quizData.value,['quizzes','items','data']):[];
    const attempts=attemptData.status==='fulfilled'?normalizeArray(attemptData.value,['attempts','items','data']):[];
    const analytics=studentData.status==='fulfilled'?studentData.value:{};
    document.getElementById('stat-available').textContent=quizzes.filter(q=>q.is_public||q.user_id===user.id).length;
    document.getElementById('stat-created').textContent=quizzes.filter(q=>q.user_id===user.id).length;
    document.getElementById('stat-completed').textContent=analytics.completed_attempts ?? attempts.filter(a=>a.is_completed).length;
    document.getElementById('stat-average').textContent=`${Number(analytics.average_score??0).toFixed(1)}%`;
    const list=document.getElementById('available-quizzes');const available=quizzes.filter(q=>q.is_public||q.user_id===user.id).slice(0,6);
    list.innerHTML=available.length?available.map(q=>quizCard(q,false)).join(''):'<div class="empty">No quizzes are available yet.</div>';
    const recent=document.getElementById('recent-attempts');const sorted=[...attempts].sort((a,b)=>new Date(b.started_at)-new Date(a.started_at)).slice(0,5);
    recent.innerHTML=sorted.length?`<table><thead><tr><th>Quiz</th><th>Started</th><th>Status</th><th>Score</th></tr></thead><tbody>${sorted.map(a=>`<tr><td>${escapeHTML(a.quiz_title||`Quiz #${a.quiz_id}`)}</td><td>${formatDate(a.started_at)}</td><td>${a.is_completed?'Completed':'In progress'}</td><td>${a.score==null?'—':`${Number(a.score).toFixed(1)}%`}</td></tr>`).join('')}</tbody></table>`:'<div class="empty">You have not attempted a quiz yet.</div>';
    if(quizData.status==='rejected'&&attemptData.status==='rejected')showMessage(alert,`Could not load dashboard data. ${quizData.reason.message}`,'error');
  }catch(error){showMessage(alert,error.message,'error');}
}
function quizCard(q,manage){return `<article class="quiz-card"><div><span class="tag">${q.is_public?'Public':'Private'}</span></div><h3>${escapeHTML(q.title)}</h3><p>${escapeHTML(q.subject?.name||'Subject not specified')}</p><p>${escapeHTML(q.description||'No description provided.')}</p><p>${formatDuration(q.duration_minutes)}</p><div class="card-actions">${manage?`<a class="button secondary small" href="create-quiz.html?quiz_id=${q.id}">Manage questions</a>`:`<a class="button small" href="take-quiz.html?quiz_id=${q.id}">Start quiz</a>`}</div></article>`}
