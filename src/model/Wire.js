export class Wire {
    constructor(fromPort, toPort) {
      if (!fromPort.canConnectTo(toPort)) {
        throw new Error("Invalid port connection");
      }
  
      this.output = fromPort.isOutput() ? fromPort : toPort;
      this.input  = fromPort.isInput()  ? fromPort : toPort;
  
      this.output.connect(this);
      this.input.connect(this);
      
      this.input.signal = this.output.signal;
    }
  
    disconnect() {
      this.output.disconnect(this);
      this.input.disconnect(this);
    }
  }
  