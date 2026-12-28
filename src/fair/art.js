import evening from '../../assets/fair/evening.jpg';
import fire from '../../assets/fair/fire.jpg';
import book from '../../assets/fair/book.jpg';
import gear from '../../assets/fair/gear.jpg';
import music from '../../assets/fair/music.jpg';
import campus from '../../assets/fair/campus.jpg';
import places from '../../assets/fair/places.jpg';
import leaders from '../../assets/fair/leaders.jpg';

// Only attach the atlas references when this activity opens. Each sheet is
// decoded once, regardless of the number of copies on the table or in a deck.
export function prepareArt(){
 const el=document.createElement('style');
 el.textContent='#fairDesk{'+[fire,book,gear,music,campus,places,leaders,evening].map((url,i)=>'--sheet'+i+':url("'+url+'")').join(';')+'}';
 document.head.append(el);
 return ()=>el.remove();
}
