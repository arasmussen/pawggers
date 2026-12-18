const { generateRecitalData } = require('../recital/recital');
const SocketServer = require('./socket');

class RecitalManager {
  constructor() {
    SocketServer.subscribe('request-recital-view', this.onRecitalDataRequest);
  }

  onRecitalDataRequest = (socket) => {
    socket.emit('update-recital-view', generateRecitalData());
  }
}

module.exports = new RecitalManager();
