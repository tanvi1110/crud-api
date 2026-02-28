import {notes} from '../data'

export async function DELETE(req, context) {

    const {id} = await context.params
    const numeric = Number(id)
    const index = notes.findIndex(note => note.id === numeric)
    if(index == -1) return Response.json({message: "note not found"}, {status: 400  })
    
    notes.splice(index, 1)
    return Response.json({message: "deleted successfully"})

}