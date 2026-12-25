// Same fixed 60 Hz inputs and output columns as DrivingHUD's Dynamics.cpp.
class SimulatorCar {
  constructor(road) {
    this.road = road;
    this.layers = 15;
    this.reset();
  }

  reset() {
    Object.assign(this, {frame:0, gear:1, auto:true, shift:0, shiftKey:0, downshift:false,
      s:this.road.grid, offset:2.45, yaw:0, speed:0, rpm:950, accel:0, brake:0, turn:0,
      metres:0, fuel:100, invalid:false, radar:false, page:0, bias:0});
  }

  changePage(direction) {
    this.page=(this.page+direction+4)%4;
  }

  adjustBias(direction) {
    if(this.page===3) this.bias=Math.min(5,Math.max(-5,this.bias+direction));
  }

  recover() {
    this.offset=this.yaw=this.speed=0;
    this.gear=1;
    this.invalid=true;
  }

  step({gas=0, brake=0, turn=0, reverse=false, hand=false}) {
    const approach=(a,b,rate)=>a+Math.max(-rate/60,Math.min(rate/60,b-a));
    const launch=this.frame>=252;
    const limits=[35,71,103,150,191,231,274];
    if(this.speed<.25 && launch && (reverse || !this.gear)) this.gear=reverse?0:1;
    if(!this.gear) gas=Number(reverse);
    this.turn=approach(this.turn,turn,this.turn*turn<=0?5:3.35);
    this.accel=approach(this.accel,gas,gas>this.accel?6:10);
    this.brake=approach(this.brake,brake,brake>this.brake?5:8);
    const kmh=this.speed*3.6;
    let target=this.gear+this.shiftKey;
    if(this.shiftKey) this.auto=false;
    this.shiftKey=0;
    if(this.auto && this.gear) {
      if(kmh>=limits[this.gear]*.988) target++;
      if(this.gear>1 && kmh<=limits[this.gear-1]*(this.brake>.05?.92:.76)) target--;
    }
    if(this.shift) this.shift--;
    if(this.gear && target>=1 && target<=6 && target!==this.gear && !this.shift && kmh<=limits[target]) {
      this.downshift=target<this.gear;
      this.gear=target;
      this.shift=12;
    }
    const blip=this.downshift && this.shift>=7 ? Math.min(.66,(12-this.shift)*.165) : 0;
    const pedal=Math.max(this.accel,blip);
    const cut=kmh>limits[this.gear]?1:this.shift>10?2/3:this.shift>8?1:0;
    // Match Dynamics.cpp. The fraction is a practice-car calibration.
    // Each axle can reach the ABS threshold independently.
    const front=.60-.02*this.bias;
    const pulse=.165+.045*Math.sin(this.frame*1.21);
    const release=demand=>this.speed>4 && demand>.88 ? 1-(1-pulse)/Math.max(1,demand) : 0;
    const abs=this.bias===0 ? release(this.brake) :
      front*release(this.brake*front/.60)+(1-front)*release(this.brake*(1-front)/.40);
    const load=pedal*(1-cut);
    const idle=950+(launch?2190:6980)*pedal;
    const aim=Math.min(8100,Math.max(idle,8000*kmh/limits[this.gear])+blip*920);
    this.rpm+=(aim-this.rpm)*(launch?.27:.19);
    const offRoad=Math.abs(this.offset)>6.5;
    const force=load*5.6/(1+.26*Math.max(0,this.gear-1))-.24-.0014*this.speed**2
      -11.3*this.brake*(1-abs)-(hand?8:0)-(offRoad?2+.18*this.speed:0)-(gas<=.01?.85:0);
    if(launch) this.speed=Math.max(0,this.speed+force/60);
    const ds=this.speed/60*(this.gear?1:-1);
    const heading=this.road.heading(this.s);
    const response=1+.03*this.bias*this.brake*Math.min(1,this.speed/8);
    const curvature=Math.min(.23,(offRoad?6:12)/(1+this.speed**2))*this.turn*(hand?1.5:1)*response;
    const bend=this.road.heading(this.s+1)-heading;
    const last=this.s;
    this.s+=ds*Math.cos(this.yaw)/Math.max(.5,1-this.offset*bend);
    this.offset+=ds*Math.sin(this.yaw);
    this.yaw=Math.max(-.95,Math.min(.95,this.yaw+ds*curvature-(this.road.heading(this.s)-heading)));
    if(Math.abs(this.offset)>8.75) {
      this.offset=Math.sign(this.offset)*8.72;
      this.yaw=-Math.sign(this.offset*ds)*.12;
      this.speed*=.45;
      this.invalid=true;
    }
    this.metres+=Math.abs(ds);
    this.fuel=Math.max(0,this.fuel-load*Math.abs(ds)*.001);
    const slip=hand || this.speed**2*Math.abs(curvature)>9;
    const result=[this.frame++,this.s,this.offset,this.yaw,this.speed*3.6,this.rpm,this.gear,
      +this.auto,pedal,this.brake,this.turn,cut,abs,this.metres,this.fuel,+slip,+this.invalid,+this.radar,this.layers,+hand,
      this.page,this.bias];
    if(last>=0 && Math.floor(last/1240)<Math.floor(this.s/1240)) this.invalid=false;
    return result;
  }
}
