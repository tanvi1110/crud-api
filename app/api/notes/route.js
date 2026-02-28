import {notes} from './data'

export async function GET() {
    return Response.json(notes)
}


export async function POST(req) {
    const body = await req.json();

    const demo = {
        id: body.id,
        title: body.title,
        desc: body.desc
    }

    notes.push(demo);

    return Response.json(demo)
}