// Waypoints sit in world coordinates, not viewport pixels.
export const places = {
  shore: {position:[-3.65,23.9],lookAt:[-5.1,2.65,2.5]},
  porch: {position:[0,8.02],lookAt:[0,1.67,5.5]},
  hearth: {position:[.75,2.4],lookAt:[-2.28,1.78,-4.52]},
  shelf: {position:[3.16,-1.57],lookAt:[3.35,2.36,-4.43]},
  desk: {position:[-3.18,-.85],lookAt:[-5.49,1.22,-.86]},
  cabinExit: {position:[3.7,13.9],lookAt:[0,1.89,5.5]}
};

export const destinations=[
  {name:"湖上望远镜",position:[-15.18,14.06],lookAt:[-17,1.48,14.25]},
  {name:"量子星环仪",position:[-12.53,13.44],lookAt:[-12.56,1.38,15.04]},
  {name:"壁炉",position:[-2.48,-1.85],lookAt:[-2.47,2.55,-4.53]},
  {name:"茶桌",position:[-3.22,2.56],lookAt:[-3.22,1.25,4.86]},
  {name:"课程书架",...places.shelf},
  {name:"窗边手札",position:[-3.31,2.41],lookAt:[-5.28,1.12,2.42]},
  {name:"科研工作台",...places.desk},
  {name:"写字台",position:[3.46,-1.69],lookAt:[5.70,1.31,-1.70]},
  {name:"阁楼实验台",position:[2.84,-.88],lookAt:[2.52,3.87,-3.29],upstairs:true},
  {name:"阁楼小讲堂",position:[2.21,-1.46],lookAt:[4.39,3.76,-1.45],upstairs:true}
];
