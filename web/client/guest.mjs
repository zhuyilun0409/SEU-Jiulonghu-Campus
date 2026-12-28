import {startGame} from '../../src/session.js';
import {roomSession} from '../../src/online/campus-session.js';

// A phone entering from the QR code never touches a student slot.
const api=globalThis.__lettersPage;
const {room,gender,outfit}=api.guest;
if(!room.connected)api.fail({reason:'房间已关闭。请等房主重新建房再扫码。'});
else startGame({...roomSession(room,gender,outfit),settings:api.settings});
