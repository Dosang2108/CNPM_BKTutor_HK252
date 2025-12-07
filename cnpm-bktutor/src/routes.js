// src/routes.js
const pageModules = import.meta.glob('./pages/*.jsx');

export const routes = Object.keys(pageModules).map((path) => {
  const name = path.match(/\.\/pages\/(.*)\.jsx$/)[1];
  let routePath = name === 'HomePage' ? '/' : `/${name.replace('Page', '').toLowerCase()}`;
  
  // Special handling for pages with dynamic parameters
  if (name === 'CourseDetailPage') {
    routePath = '/coursedetail/:sessionId';
  } else if (name === 'MeetingMinutesPage') {
    routePath = '/meetingminutes/:sessionId';
  } else if (name === 'SurveyPage') {
    routePath = '/survey/:sessionId';
  } else if (name === 'TutorSessionDetailPage') {
    routePath = '/tutorsessiondetail/:sessionId';
  }

  return {
    path: routePath,
    importFn: pageModules[path], // **keep as a function**
  };
});