# Backend (not made by me):
There isn't really any documentation for this, so I made this.  

Rate limit: 30req-in-15min  
API URL: "https://oma-trivia-api-0f8ffa1eed2e.herokuapp.com/api/questions"  
Supported categories:
```js
const CATEGORIES = [
    {id:"maantieto", name:"Geography"},
    {id:"yleistieto", name:"General knowledge"},
    {id:"historia", name:"History"},
    {id:"taide ja kulttuuri", name:"Art and culture"},
    {id:"tiede", name:"Science"},
    {id:"urheilu", name:"Sports"}
]
```  

Usage (example): 
```js
async function fetchQuestion(category) {
    const response = await fetch("https://oma-trivia-api-0f8ffa1eed2e.herokuapp.com/api/questions",{
        method: "POST",
        headers: {
            "Content-Type":"application/json"
        },
        body: JSON.stringify({
            category: category, // See "Supported categories"
            difficulty: "keskitaso", // Supported values: Easy("helppo"), Normal("keskitaso"), Hard("vaikea")  
            ageGroup: "13-15", // Supported values: 10-12, 13-15, 16-18
            count: 1, // How many questions will be returned, supported values: 1-5
            language: englanti // Supported values: English("englanti"), Finnish("suomi"), Swedish("ruotsi")
        })
    });

    if (!response.ok){
        let error = new Error(`Question search failed with error: (${response.status})`);
        error.status = response.status;
        throw error;
    }

    const data = await response.json();
    console.log(data); // Console log the returned data
}
```

Output (example):
```json
{
    "category": "Sports",
    "difficulty": "keskitaso",
    "question": "In which sport is the pommel horse used?",
    "answers": [
        "Swimming", // index 0
        "Artistic gymnastics", // index 1
        "Fencing", // index 2
        "Tennis" // index 3
    ],
    "correctAnswer": 1, // index for the correct answer
    "explanation": "The pommel horse is an apparatus used in men's artistic gymnastics."
} 
```