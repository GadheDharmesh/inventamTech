const fs = require("fs");

// Load JSON
let JSONdata = JSON.parse(fs.readFileSync("test.json", "utf-8"));

//Get average budget of all active campaigns from Marketing department
function getAvgActiveCampaignBudget(company) {
  const marketing = company.departments.find(
    (d) => d.name === "Marketing"
  );

  if (!marketing) return 0;

  const activeBudgets = [];

  marketing.teams.forEach((team) => {
    if (team.campaigns) {
      team.campaigns.forEach((c) => {
        if (c.active) activeBudgets.push(c.budget);
      });
    }
  });

  const total = activeBudgets.reduce((s, v) => s + v, 0);

  return activeBudgets.length ? total / activeBudgets.length : 0;
}

//Get completed project from Engineering department

function getCompletedProjects(company) {
  const engineering = company.departments.find(
    (d) => d.name === "Engineering"
  );

  const completed = [];

  engineering?.teams.forEach((team) => {
    if (team.projects) {
      team.projects.forEach((p) => {
        if (p.completed) {
          completed.push({
            name: p.name,
            team: team.name,
            budget: p.budget,
          });
        }
      });
    }
  });

  return completed;
}

//Get single manager who has more running projects or campaigns with high budget

function getTopManager(company) {
  const managerMap = {};

  company.departments.forEach((dept) => {
    dept.teams.forEach((team) => {
      if (team.lead?.is_manager) {
        const name = team.lead.name;

        if (!managerMap[name]) managerMap[name] = 0;

        // Projects
        if (team.projects) {
          team.projects.forEach((p) => {
            if (!p.completed) managerMap[name] += p.budget;
          });
        }
        // minor confution   case 1: either we have project or campaign  ;
        //                   case 2: we have both project and campaign  ;

        // Campaigns
         if (team.campaigns) {
          team.campaigns.forEach((c) => {
            if (c.active) managerMap[name] += c.budget;
          });
        }
      }
    });
  });

  // Find highest budget manager
  let best = null;

  Object.entries(managerMap).forEach(([name, budget]) => {
    if (!best || budget > best.budget) {
      best = { name, budget };
    }
  });

  return best;
}

// Return project name whose team member are same.
function getSimilarProjects(company) {
  const projectMap = {};

  company.departments.forEach((dept) => {
    dept.teams.forEach((team) => {
      if (team.projects) {
        team.projects.forEach((project) => {
          const members = project.team_members || [];
          const key = JSON.stringify(members.sort());

          if (!projectMap[key]) projectMap[key] = [];
          projectMap[key].push(project.name);
        });
      }
    });
  });

  const result = [];

  Object.entries(projectMap).forEach(([membersKey, projectList]) => {
    if (projectList.length > 1) {
      result.push({
        projects: projectList,
        members: JSON.parse(membersKey),
      });
    }
  });

  return result;
}

// quetinti 1 taske 1 to 4
function manipulateCompany(company) {
  return {
    company: company.name,
    avgActiveCampaignBudget: getAvgActiveCampaignBudget(company),
    completedProjects: getCompletedProjects(company),
    topManager: getTopManager(company),
    similarProjects: getSimilarProjects(company),
  };
}

// Process all companies
const results = JSONdata.map((company) => manipulateCompany(company));

console.log(JSON.stringify(results, null, 2));
