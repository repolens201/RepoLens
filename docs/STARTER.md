# Starter provenance

Teacher-specified starter: https://github.com/mabobakaraslam/startingApp-nextjs-typescript

The starter was cloned and extended, rather than recreated from an unrelated template. Existing dependencies and the App Router structure were retained. Login/register sample pages were removed because the project brief explicitly excludes authentication. Unused starter navbar/footer page routes were removed.

The provided globals.css was not edited. Project styling lives in workspace.module.css. Verify with:

```sh
node -e "const f=require('fs'),c=require('crypto');console.log(c.createHash('sha256').update(f.readFileSync('src/app/globals.css')).digest('hex')===f.readFileSync('docs/globals.sha256','utf8').trim())"
```

Source requirements: supplied Assignment 1-2.pdf, GitHub project section of AWD_Projects-2.pdf, and GitHub Project Intelligence Platform Documentation.pdf. Unrelated project descriptions in the assignment list were not implemented.
