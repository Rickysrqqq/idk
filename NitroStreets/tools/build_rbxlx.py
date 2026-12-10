#!/usr/bin/env python3
"""Packs src/ into NitroStreets.rbxlx (open it directly in Roblox Studio, no Rojo needed).

Mapping (identical to default.project.json):
  src/shared -> ReplicatedStorage.Shared
  src/server -> ServerScriptService.Server
  src/client -> StarterPlayer.StarterPlayerScripts.Client
  *.server.lua -> Script, *.client.lua -> LocalScript, *.lua -> ModuleScript
"""
import os, sys
from xml.sax.saxutils import escape

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "..")
SRC = os.path.join(ROOT, "src")
OUT = os.path.join(ROOT, "NitroStreets.rbxlx")

_n = [0]
def ref():
    _n[0] += 1
    return f"RBX{_n[0]}"

def prop_name(n):
    return f'<string name="Name">{escape(n)}</string>'

def script_item(cls, name, source, indent):
    src = source.replace("]]>", "]] >")
    pad = "\t" * indent
    return (f'{pad}<Item class="{cls}" referent="{ref()}">\n'
            f'{pad}\t<Properties>\n{pad}\t\t{prop_name(name)}\n'
            f'{pad}\t\t<ProtectedString name="Source"><![CDATA[{src}]]></ProtectedString>\n'
            f'{pad}\t</Properties>\n{pad}</Item>\n')

def folder_xml(path, name, indent):
    pad = "\t" * indent
    out = f'{pad}<Item class="Folder" referent="{ref()}">\n{pad}\t<Properties>\n{pad}\t\t{prop_name(name)}\n{pad}\t</Properties>\n'
    out += children_xml(path, indent + 1)
    out += f"{pad}</Item>\n"
    return out

def children_xml(path, indent):
    out = ""
    for entry in sorted(os.listdir(path)):
        full = os.path.join(path, entry)
        if os.path.isdir(full):
            out += folder_xml(full, entry, indent)
        elif entry.endswith(".server.lua"):
            out += script_item("Script", entry[:-len(".server.lua")], open(full, encoding="utf-8").read(), indent)
        elif entry.endswith(".client.lua"):
            out += script_item("LocalScript", entry[:-len(".client.lua")], open(full, encoding="utf-8").read(), indent)
        elif entry.endswith(".lua"):
            out += script_item("ModuleScript", entry[:-len(".lua")], open(full, encoding="utf-8").read(), indent)
    return out

def service(cls, name, inner="", extra_props="", indent=1):
    pad = "\t" * indent
    return (f'{pad}<Item class="{cls}" referent="{ref()}">\n{pad}\t<Properties>\n{pad}\t\t{prop_name(name)}\n{extra_props}'
            f'{pad}\t</Properties>\n{inner}{pad}</Item>\n')

def main():
    shared = folder_xml(os.path.join(SRC, "shared"), "Shared", 2)
    server = folder_xml(os.path.join(SRC, "server"), "Server", 2)
    client = folder_xml(os.path.join(SRC, "client"), "Client", 4)

    sps = service("StarterPlayerScripts", "StarterPlayerScripts", client, indent=3)
    scs = service("StarterCharacterScripts", "StarterCharacterScripts", "", indent=3)

    body = ""
    body += service("Workspace", "Workspace", "", '\t\t\t<bool name="StreamingEnabled">false</bool>\n')
    body += service("Lighting", "Lighting", "", '\t\t\t<token name="Technology">4</token>\n')
    body += service("ReplicatedStorage", "ReplicatedStorage", shared)
    body += service("ServerScriptService", "ServerScriptService", server)
    body += service("StarterPlayer", "StarterPlayer", sps + scs)

    xml = ('<?xml version="1.0" encoding="utf-8"?>\n'
           '<roblox xmlns:xmime="http://www.w3.org/2005/05/xmlmime" '
           'xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" '
           'xsi:noNamespaceSchemaLocation="http://www.roblox.com/roblox.xsd" version="4">\n'
           '\t<Meta name="ExplicitAutoJoints">true</Meta>\n' + body + '</roblox>\n')
    with open(OUT, "w", encoding="utf-8") as f:
        f.write(xml)
    print("wrote", os.path.relpath(OUT), f"({len(xml)//1024} KB, {_n[0]} instances)")

main()
